/**
 * The plates there are, by name. Kept apart from the scenes in plates.ts so
 * the data file can name one without pulling in drawing code that needs a
 * browser: the build's SEO plugin reads src/data/site.ts under Node.
 */
export type PlateId =
  | 'backlog'
  | 'gallery'
  | 'detect'
  | 'rover'
  | 'waveform'
  | 'kanban'
  | 'atlas'
  | 'credit'
  | 'speech'
  | 'trace'
  | 'clusters'
  | 'forecast'
  | 'chess'
  | 'badminton'
  | 'drawing'
  | 'f1'
