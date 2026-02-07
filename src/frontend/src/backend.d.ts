import type { Principal } from "@icp-sdk/core/principal";
export interface Some<T> {
    __kind__: "Some";
    value: T;
}
export interface None {
    __kind__: "None";
}
export type Option<T> = Some<T> | None;
export interface PayPalConfig {
    description: string;
    productName: string;
    price: Amount;
}
export interface Amount {
    value: bigint;
    currency: string;
}
export enum UserRole {
    admin = "admin",
    user = "user",
    guest = "guest"
}
export interface backendInterface {
    assignCallerUserRole(user: Principal, role: UserRole): Promise<void>;
    getCallerUserRole(): Promise<UserRole>;
    getDefaultPrice(): Promise<Amount>;
    getPaypalConfig(_currency: string): Promise<PayPalConfig>;
    getTransactionAmount(transactionId: string): Promise<Amount | null>;
    isCallerAdmin(): Promise<boolean>;
    isDiscountedUser(email: string): Promise<boolean>;
    markPremiumPaid(email: string): Promise<boolean>;
    setTransactionAmount(transactionId: string, amount: Amount): Promise<boolean>;
}
