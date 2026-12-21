export interface SessionResponse {
    guest: boolean;
}

export interface MeResponse {
    guest: boolean;
    email?: string;
}

export interface ValidateResponse extends SessionResponse {
    clientId: string;
}
