/**
 * Request payload for creating a customer
 */
export interface CreateCustomerRequest {
  external_id?: string;
  email: string; // required, must be valid email
  name?: string;
  phone?: string;
  description?: string;
  balance_in_pennies?: number; // int32
  currency?: string; // required if balance_in_pennies is set
  default_source_id?: string; // must be valid UUID if provided
  invoice_prefix?: string;
  next_invoice_sequence?: number; // int32
  tax_exempt?: boolean;
  tax_ids?: Record<string, unknown>;
  metadata?: Record<string, unknown>;
  livemode?: boolean;
}

/**
 * Request payload for updating a customer
 */
export interface UpdateCustomerRequest {
  external_id?: string;
  email?: string;
  name?: string;
  phone?: string;
  description?: string;
  balance_in_pennies?: number;
  currency?: string;
  default_source_id?: string;
  invoice_prefix?: string;
  next_invoice_sequence?: number;
  tax_exempt?: boolean;
  tax_ids?: Record<string, unknown>;
  metadata?: Record<string, unknown>;
  livemode?: boolean;
}

/**
 * Response structure for customer data
 */
export interface CustomerResponse {
  id: string;
  object: string;
  workspace_id: string;
  external_id?: string;
  email: string;
  name?: string;
  phone?: string;
  description?: string;
  metadata?: Record<string, unknown>;
  balance_in_pennies: number;
  currency: string;
  default_source_id?: string;
  invoice_prefix?: string;
  next_invoice_number: number;
  tax_exempt: boolean;
  tax_ids?: Record<string, unknown>;
  livemode: boolean;
  created_at: number;
  updated_at: number;
  workspace_name?: string;
  business_name?: string;
}
