import React, { useEffect, useState } from "react";
import './PDFViewer.css';

const PDFViewer = ({ file }) => {
  const [pdfUrl, setPdfUrl] = useState(null);

  useEffect(() => {
    if (file) {
      const url = URL.createObjectURL(file);
      setPdfUrl(url);
      return () => {
        URL.revokeObjectURL(url);
      };
    }
  }, [file]);

  if (!file || !pdfUrl) {
    return (
      <div className="pdf-placeholder">
        <p>Awaiting document upload...</p>
      </div>
    );
  }

  return (
    <div className="pdf-viewer">
      <object
        data={`${pdfUrl}#view=FitH`}
        type="application/pdf"
        className="pdf-object"
      >
        <p>Your system does not support PDF viewing capabilities. Please download to view.</p>
      </object>
    </div>
  );
};

export default PDFViewer; 