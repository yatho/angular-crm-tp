export type Civility = 'M.' | 'Mme';

/** A consumer (customer) as returned by the API. Dates are epoch milliseconds. */
export interface Consumer {
  id: number;
  civility: Civility;
  firstname: string;
  lastname: string;
  email: string;
  phone: string;
  createdAt: number;
  updatedAt: number;
}

/**
 * What the user can edit: everything except the fields owned by the server.
 * Derived from `Consumer` with a utility type, so both stay in sync automatically.
 */
export type ConsumerInput = Omit<Consumer, 'id' | 'createdAt' | 'updatedAt'>;

export interface ConsumerListParams {
  /** Free text search (name or e-mail). Empty string = no filter. */
  query: string;
  /** 1-based page number. */
  page: number;
  pageSize: number;
}

/** Shape of a `400` answer from the API when the payload is invalid. */
export interface ValidationErrorBody {
  message: string;
  errors: Partial<Record<keyof ConsumerInput, string>>;
}
