export interface SessionResponse {
    clientId: string;
    guest: boolean;
}

export interface MeResponse {
    clientId: string;
    guest: boolean;
    email?: string;
}
