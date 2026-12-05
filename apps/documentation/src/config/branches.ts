export const baseUrls = { main: '/parcel-panic/docs/', development: '/parcel-panic/docs/development/' } as const;
export const variant = process.env.DOCS_VARIANT === 'development' ? 'development' : 'main';
export const sourceRef = process.env.DOCS_SOURCE_REF || variant;
