// Adres en openbare sleutel van Supabase. Deze sleutel mag in openbare code staan: hij geeft zonder
// inloggen geen toegang, en de databaseregels zorgen dat iedereen alleen zijn eigen gegevens ziet.
// Zet hier NOOIT een "service_role" of "secret" sleutel neer.
export const SUPABASE_URL: string = import.meta.env.VITE_SUPABASE_URL ?? 'https://jbhqzuxmidplrsoccrlw.supabase.co';
export const SUPABASE_KEY: string = import.meta.env.VITE_SUPABASE_KEY ?? 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImpiaHF6dXhtaWRwbHJzb2Njcmx3Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTc3OTMwMTksImV4cCI6MjExMzM2OTAxOX0.J1pjsIRcUT2aEJqy1bsGgqzUzZhyHrBBjs7efwJ4W-Y';
