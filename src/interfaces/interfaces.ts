export type Metadata = {
    tenantId: string;
    userId?: string;
    email?: string;
    name?: string;
}

export type EmbeddedAppCodeVariables = {
    clientId: string;
    clientSecret: string;
    metadata?: Metadata;
}

export type EmbeddedCodeResponse = {
    data: {
        embeddedAppCode: {
            code: string;
        }
    };
    errors?: Array<{ message: string }>;
};