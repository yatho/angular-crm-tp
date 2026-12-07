import { afterNextRender, Directive, ElementRef, inject } from '@angular/core';

/**
 * Attribute directive: gives the keyboard focus to its host element once it is rendered.
 *
 * Usage: `<input crmAutofocus />`.
 * `afterNextRender` guarantees the element is really in the DOM (and never runs on the server).
 */
@Directive({
  selector: '[crmAutofocus]',
})
export class Autofocus {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

  constructor() {
    afterNextRender(() => this.host.focus());
  }
}
