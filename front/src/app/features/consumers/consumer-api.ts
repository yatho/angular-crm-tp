import { HttpClient, httpResource } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import { Observable } from 'rxjs';
import { API_BASE_URL } from '../../core/http/api-base-url';
import { Consumer, ConsumerInput, ConsumerListParams } from './consumer.model';

/**
 * Everything the app knows about the `/consumers` REST endpoints.
 *
 * - READ operations are exposed as reactive resources (`httpResource`): they re-fetch by
 *   themselves when the signals read in their request function change.
 * - WRITE operations (create, update, delete) are plain `HttpClient` calls returning
 *   Observables: a resource is meant for reading and would cancel an in-flight mutation.
 */
@Service()
export class ConsumerApi {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${inject(API_BASE_URL)}/consumers`;

  /**
   * Paginated and filtered list. Must be called in an injection context
   * (e.g. a component field initializer).
   * The total number of matching consumers is in the `X-Total-Count` response header.
   */
  listResource(params: () => ConsumerListParams) {
    return httpResource<Consumer[]>(() => {
      const { query, page, pageSize } = params();
      return { url: this.baseUrl, params: { q: query, _page: page, _limit: pageSize } };
    });
  }

  /**
   * One consumer by id. While `id()` is `undefined` no request is made (resource stays idle):
   * this is how the "create" mode (no id in the URL) avoids a useless call.
   */
  byIdResource(id: () => string | undefined) {
    return httpResource<Consumer>(() => {
      const value = id();
      return value === undefined ? undefined : `${this.baseUrl}/${encodeURIComponent(value)}`;
    });
  }

  create(input: ConsumerInput): Observable<Consumer> {
    return this.http.post<Consumer>(this.baseUrl, input);
  }

  update(id: number, input: ConsumerInput): Observable<Consumer> {
    return this.http.put<Consumer>(`${this.baseUrl}/${id}`, input);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/${id}`);
  }
}
