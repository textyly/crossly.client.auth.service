export type AccountType = 'guest' | 'google';

export interface AccountResponse {
    account: AccountType;
    email?: string;
}

export interface ClientResponse {
    clientId: string;
}
