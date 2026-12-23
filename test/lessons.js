// Export new exercise positions to scratch only, then check the results
// before choosing them for a subsequent release of the teaching library.
require('node:fs').mkdirSync('scratch',{recursive:true});
require('./workshop-examples');
