import { DatePipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, DestroyRef, inject, linkedSignal, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { debounce, form, FormField } from '@angular/forms/signals';
import { MatButton, MatIconButton } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatFormField, MatLabel, MatSuffix } from '@angular/material/form-field';
import { MatIcon } from '@angular/material/icon';
import { MatInput } from '@angular/material/input';
import { MatPaginator, PageEvent } from '@angular/material/paginator';
import { MatProgressBar } from '@angular/material/progress-bar';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatTableModule } from '@angular/material/table';
import { RouterLink } from '@angular/router';
import { filter, switchMap } from 'rxjs';
import { ConfirmDialog, ConfirmDialogData } from '../../../shared/confirm-dialog/confirm-dialog';
import { PhonePipe } from '../../../shared/phone-pipe';
import { ConsumerApi } from '../consumer-api';
import { Consumer } from '../consumer.model';

const SEARCH_DEBOUNCE_MS = 300;
const DEFAULT_PAGE_SIZE = 10;
const SNACK_BAR_DURATION_MS = 4000;

@Component({
  imports: [
    DatePipe,
    FormField,
    MatButton,
    MatFormField,
    MatIcon,
    MatIconButton,
    MatInput,
    MatLabel,
    MatPaginator,
    MatProgressBar,
    MatSuffix,
    MatTableModule,
    PhonePipe,
    RouterLink,
  ],
  selector: 'crm-consumer-list',
  styleUrl: './consumer-list.scss',
  templateUrl: './consumer-list.html',
})
export class ConsumerList {
  private readonly api = inject(ConsumerApi);
  private readonly dialog = inject(MatDialog);
  private readonly snackBar = inject(MatSnackBar);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly displayedColumns = ['name', 'email', 'phone', 'createdAt', 'actions'] as const;
  protected readonly pageSizeOptions = [10, 25, 50];

  // --- Search ---------------------------------------------------------------------------------
  // The search box is a tiny Signal Form. The `debounce` rule only pushes the typed text into the
  // model 300 ms after the last keystroke, so we do not hit the API on every key press.
  private readonly searchModel = signal({ query: '' });
  protected readonly searchForm = form(this.searchModel, (path) => {
    debounce(path.query, SEARCH_DEBOUNCE_MS);
  });
  private readonly query = computed(() => this.searchModel().query.trim());

  // --- Pagination -----------------------------------------------------------------------------
  protected readonly pageSize = signal(DEFAULT_PAGE_SIZE);
  /** 1-based. A `linkedSignal` is a writable signal that is reset when its source changes. */
  protected readonly page = linkedSignal({ source: this.query, computation: () => 1 });

  // --- Data -----------------------------------------------------------------------------------
  /** Re-fetches by itself whenever query, page or pageSize change. */
  protected readonly consumers = this.api.listResource(() => ({
    query: this.query(),
    page: this.page(),
    pageSize: this.pageSize(),
  }));

  /**
   * While a new page is loading the resource has no value, and `value()` THROWS in error state
   * (hence the `hasValue()` guard). Falling back to the previous rows keeps them on screen and
   * avoids an annoying empty-table flash between two pages.
   */
  protected readonly rows = linkedSignal<Consumer[] | undefined, Consumer[]>({
    source: () => (this.consumers.hasValue() ? this.consumers.value() : undefined),
    computation: (value, previous) => value ?? previous?.value ?? [],
  });

  private readonly totalFromHeader = computed(() => {
    const header = this.consumers.headers()?.get('X-Total-Count');
    return header === null || header === undefined ? undefined : Number(header);
  });
  /** Same idea as `rows`: keep the last known total while loading so the paginator does not jump. */
  protected readonly total = linkedSignal<number | undefined, number>({
    source: this.totalFromHeader,
    computation: (value, previous) => value ?? previous?.value ?? 0,
  });

  protected trackById(_index: number, consumer: Consumer): number {
    return consumer.id;
  }

  protected onPage(event: PageEvent): void {
    this.pageSize.set(event.pageSize);
    this.page.set(event.pageIndex + 1);
  }

  protected confirmDelete(consumer: Consumer): void {
    const data: ConfirmDialogData = {
      title: 'Supprimer ce client ?',
      message: `${consumer.firstname} ${consumer.lastname} sera définitivement supprimé(e).`,
      confirmLabel: 'Supprimer',
    };

    this.dialog
      .open<ConfirmDialog, ConfirmDialogData, boolean>(ConfirmDialog, { data })
      .afterClosed()
      .pipe(
        filter((confirmed) => confirmed === true),
        switchMap(() => this.api.delete(consumer.id)),
        // The subscription is closed automatically when the component is destroyed.
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: () => this.onDeleted(),
        error: (error: unknown) => this.onDeleteFailed(error),
      });
  }

  private onDeleted(): void {
    this.snackBar.open('Client supprimé.', 'OK', { duration: SNACK_BAR_DURATION_MS });
    // Deleting the only row of the last page: go back one page instead of showing an empty page.
    if (this.rows().length === 1 && this.page() > 1) {
      this.page.update((page) => page - 1);
    } else {
      this.consumers.reload();
    }
  }

  private onDeleteFailed(error: unknown): void {
    if (error instanceof HttpErrorResponse && error.status === 404) {
      // Somebody else deleted it in the meantime: just refresh the list.
      this.snackBar.open("Ce client n'existe plus.", 'OK', { duration: SNACK_BAR_DURATION_MS });
      this.consumers.reload();
    }
    // Other failures (network, 5xx, expired session) are already reported by the error interceptor.
  }
}
