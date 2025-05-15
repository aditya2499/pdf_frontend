const fs = require('fs');
const path = require('path');

// Create the directory if it doesn't exist
const publicDir = path.join(__dirname, 'public');
if (!fs.existsSync(publicDir)) {
  fs.mkdirSync(publicDir);
}

// Copy the worker file from node_modules to public directory
const workerSrc = path.join(__dirname, 'node_modules', 'pdfjs-dist', 'build', 'pdf.worker.min.js');
const workerDest = path.join(publicDir, 'pdf.worker.min.js');

fs.copyFileSync(workerSrc, workerDest);
console.log('PDF worker file copied successfully!'); 