export interface User {
    id: string;
    name: string;
    email: string;
    role: 'user' | 'admin';
    createdAt: string;
}

export interface OnlineUser {
    id: string;
    name: string;
}

export interface Message {
    id: string;
    clientId: string;
    text: string;
    sender: OnlineUser;
    createdAt: string;
}

export interface Stats {
    totalMessages: number;
    totalUsers: number;
}

export interface FieldError {
    field: string;
    message: string;
}
