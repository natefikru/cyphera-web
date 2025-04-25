import { CypheraAPI, UserRequestContext } from './api';
import type { Customer, CustomerRequest, CustomerResponse, PaginatedResponse } from '@/types/api';

/**
 * Pagination parameters for customer list requests
 */
interface CustomerPaginationParams {
  limit?: number;
  page?: number;
}

/**
 * Customers API class for handling customer-related API requests
 * Extends the base CypheraAPI class (STATELESS regarding user)
 */
export class CustomersAPI extends CypheraAPI {
  /**
   * Transform a CustomerResponse into a Customer with UI-specific fields
   */
  private transformCustomerResponse(data: CustomerResponse): Customer {
    return {
      ...data,
      // Ensure required fields are present
      name: data.name || '',
      email: data.email || '',
      balance: data.balance_in_pennies / 100,
    };
  }

  /**
   * Gets customers for the current account and workspace with pagination
   * @param context - The user request context (token, IDs)
   * @param params - Pagination parameters
   * @returns Promise with the customers response and pagination metadata
   * @throws Error if the request fails
   */
  async getCustomers(
    context: UserRequestContext,
    params?: CustomerPaginationParams
  ): Promise<{
    object: string;
    customers: Customer[];
    hasMore: boolean;
    total: number;
  }> {
    const queryParams = new URLSearchParams();
    if (params?.limit) queryParams.append('limit', params.limit.toString());
    if (params?.page) queryParams.append('page', params.page.toString());
    const url = `${this.baseUrl}/customers?${queryParams.toString()}`;

    try {
      const response = await fetch(url, {
        method: 'GET',
        headers: this.getHeaders(context),
        cache: 'no-store',
      });
      const data = await this.handleResponse<PaginatedResponse<CustomerResponse>>(response);
      return {
        customers: data.data.map(this.transformCustomerResponse),
        object: data.object,
        hasMore: data.has_more,
        total: data.total,
      };
    } catch (error) {
      console.error('Customers fetch failed:', error);
      throw error;
    }
  }

  /**
   * Gets a single customer by ID
   * @param context - The user request context (token, IDs)
   * @param customerId - The ID of the customer to fetch
   * @returns Promise with the customer response
   * @throws Error if the request fails
   */
  async getCustomerById(context: UserRequestContext, customerId: string): Promise<Customer> {
    try {
      const response = await fetch(`${this.baseUrl}/customers/${customerId}`, {
        method: 'GET',
        headers: this.getHeaders(context),
      });
      const data = await this.handleResponse<CustomerResponse>(response);
      return this.transformCustomerResponse(data);
    } catch (error) {
      console.error('Customer fetch failed:', error);
      throw error;
    }
  }

  /**
   * Creates a new customer
   * @param context - The user request context (token, IDs)
   * @param customerData - The customer data to create
   * @returns Promise with the created customer response
   * @throws Error if the request fails
   */
  async createCustomer(
    context: UserRequestContext,
    customerData: CustomerRequest
  ): Promise<Customer> {
    try {
      const response = await fetch(`${this.baseUrl}/customers`, {
        method: 'POST',
        headers: this.getHeaders(context),
        body: JSON.stringify(customerData),
      });
      const data = await this.handleResponse<CustomerResponse>(response);
      return this.transformCustomerResponse(data);
    } catch (error) {
      console.error('Customer creation failed:', error);
      throw error;
    }
  }

  /**
   * Updates a customer
   * @param context - The user request context (token, IDs)
   * @param customerId - The ID of the customer to update
   * @param customerData - The customer data to update
   * @returns Promise with the updated customer response
   * @throws Error if the request fails
   */
  async updateCustomer(
    context: UserRequestContext,
    customerId: string,
    customerData: Partial<CustomerRequest>
  ): Promise<Customer> {
    try {
      const response = await fetch(`${this.baseUrl}/customers/${customerId}`, {
        method: 'PUT',
        headers: this.getHeaders(context),
        body: JSON.stringify(customerData),
      });
      const data = await this.handleResponse<CustomerResponse>(response);
      return this.transformCustomerResponse(data);
    } catch (error) {
      console.error('Customer update failed:', error);
      throw error;
    }
  }

  /**
   * Deletes a customer
   * @param context - The user request context (token, IDs)
   * @param customerId - The ID of the customer to delete
   * @returns Promise<void>
   * @throws Error if the request fails
   */
  async deleteCustomer(context: UserRequestContext, customerId: string): Promise<void> {
    try {
      const response = await fetch(`${this.baseUrl}/customers/${customerId}`, {
        method: 'DELETE',
        headers: this.getHeaders(context),
      });
      await this.handleResponse<void>(response); // Use handleResponse for status check
    } catch (error) {
      console.error('Customer deletion failed:', error);
      throw error;
    }
  }
}
