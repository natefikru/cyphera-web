import type { Session } from '@auth0/nextjs-auth0';
import { CypheraAPI } from './api';
import { UsersAPI } from './users';
import { AccountsAPI } from './accounts';
import { CustomersAPI } from './customers';

export { CypheraAPI } from './api';
export { UsersAPI } from './users';
export { AccountsAPI } from './accounts';
export { CustomersAPI } from './customers';

/**
 * Combined API class that provides access to all API functionality
 */
export class CypheraAPIClient extends CypheraAPI {
  public readonly users: UsersAPI;
  public readonly accounts: AccountsAPI;
  public readonly customers: CustomersAPI;

  constructor() {
    super();
    this.users = new UsersAPI();
    this.accounts = new AccountsAPI();
    this.customers = new CustomersAPI();
  }

  /**
   * Sets the request data from the session for all API instances
   */
  setRequestData(session: Session) {
    super.setRequestData(session);
    this.users.setRequestData(session);
    this.accounts.setRequestData(session);
    this.customers.setRequestData(session);
  }
}
