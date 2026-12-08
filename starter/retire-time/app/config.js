// retire-time starter kit · your project's settings. Fill these in (Module 6).
//
// Find the first two in Supabase: Project Settings → API (or the "Connect" button).
// They are PUBLIC on purpose: every visitor's browser downloads this file. That's safe,
// because Row Level Security decides what each visitor can actually read (Module 6).
//
// NEVER put the service_role key here. It skips every security rule (Module 8).

window.RT_CONFIG = {
  supabaseUrl: '',        // like 'https://abcdefghijklmnop.supabase.co'
  supabaseAnonKey: '',    // the "anon" / "publishable" key, a long string

  // Module 10: the PUBLIC half of your VAPID key pair. The private half goes in
  // Edge Functions → Secrets as VAPID_PRIVATE_KEY, never here.
  vapidPublicKey: ''
};
