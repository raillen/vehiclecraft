// Key unions shared by the car tables. They live here (no imports) so a table never imports the file that reads it:
// layout.ts and profile.ts re-export them under their historical names.
export type NoseShape = 'rounded' | 'wedge' | 'boxy' | 'domed' | 'aero-formula' | 'vintage-brass';
export type RearShape = 'upright' | 'sloped' | 'kammback' | 'fastback';
