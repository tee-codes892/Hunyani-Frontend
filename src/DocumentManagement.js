import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { listDocuments, uploadDocument, deleteDocumentApi } from './api/documents';
import Swal from 'sweetalert2';

const DocumentManagement = () => {
  const [documents, setDocuments] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [searchTerm, setSearchTerm] = useState('');
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);

  const categories = ['All', 'HR', 'Policies', 'Forms', 'Reports', 'Training'];

  // Fetch documents from Firestore
  const normalizeDoc = (d) => ({
    ...d,
    fileUrl: d.fileUrl || d.file_url,
    uploadDate: d.uploadDate || d.upload_date,
    storagePath: d.storagePath || d.storage_path,
  });

  const fetchDocuments = async () => {
    try {
      const raw = await listDocuments(selectedCategory === 'All' ? undefined : selectedCategory);
      setDocuments(raw.map(normalizeDoc));
    } catch (error) {
      console.error("Error fetching documents: ", error);
      await Swal.fire({
        icon: 'error',
        title: 'Load Documents Failed',
        text: 'Failed to load documents. Please try again later.',
      });
    }
  };

  // Load documents on component mount and when category changes
  useEffect(() => {
    fetchDocuments();
  }, [selectedCategory]);

  const filteredDocuments = documents.filter(doc => {
    return doc.name.toLowerCase().includes(searchTerm.toLowerCase());
  });

  // Handle file upload
  const handleFileUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const { value: category } = await Swal.fire({
      title: 'Select document category',
      input: 'select',
      inputOptions: categories.filter((c) => c !== 'All').reduce((acc, c) => {
        acc[c] = c;
        return acc;
      }, {}),
      inputValue: 'HR',
      inputPlaceholder: 'Choose a category',
      showCancelButton: true,
      confirmButtonText: 'Continue',
    });
    if (!category) return;

    setIsUploading(true);
    setUploadProgress(30);
    try {
      await uploadDocument(file, category, file.name);
      setUploadProgress(100);
      await fetchDocuments();
    } catch (error) {
      console.error('Upload failed: ', error);
      await Swal.fire({
        icon: 'error',
        title: 'Upload Failed',
        text: 'Upload failed. Please try again.',
      });
    } finally {
      setIsUploading(false);
      setUploadProgress(0);
      e.target.value = '';
    }
  };

  // Handle document download
  const handleDownload = (fileUrl, fileName) => {
    const link = document.createElement('a');
    link.href = fileUrl;
    link.setAttribute('download', fileName);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Handle document preview
  const handlePreview = (fileUrl) => {
    window.open(fileUrl, '_blank');
  };

  // Handle document deletion
  const handleDelete = async (id) => {
    const result = await Swal.fire({
      icon: 'warning',
      title: 'Delete Document?',
      text: 'Are you sure you want to delete this document?',
      showCancelButton: true,
      confirmButtonText: 'Yes, delete it',
      cancelButtonText: 'Cancel',
      confirmButtonColor: '#d33',
    });
    if (result.isConfirmed) {
      try {
        await deleteDocumentApi(id);
        setDocuments(documents.filter(doc => doc.id !== id));
      } catch (error) {
        console.error("Error deleting document: ", error);
        await Swal.fire({
          icon: 'error',
          title: 'Delete Failed',
          text: 'Failed to delete document. Please try again.',
        });
      }
    }
  };

  // Handle search form submission
  const handleSearch = (e) => {
    e.preventDefault();
    fetchDocuments();
  };

  return (
    <>
      {/* Header */}
      <header className="bg-success text-white py-4 position-relative">
        <div className="container d-flex justify-content-between align-items-center">
          <h1 className="mb-0">Document Management</h1>
          <div className="d-flex">
            <Link to="/dashboard" className="btn btn-success me-2" style={{ backgroundColor: '#388e3c' }}>
              Back to Dashboard
            </Link>
          </div>
        </div>
        <div className="position-absolute bottom-0 start-0 w-100" style={{ height: '5px', backgroundColor: '#388e3c' }}></div>
      </header>

      <div className="container py-4">
        {/* Search and Filter */}
        <div className="row mb-4">
          <div className="col-md-6">
            <form onSubmit={handleSearch}>
              <div className="input-group">
                <input
                  type="text"
                  className="form-control"
                  placeholder="Search documents..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
                <button className="btn btn-success" type="submit">Search</button>
              </div>
            </form>
          </div>
          <div className="col-md-4">
            <select 
              className="form-select"
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
            >
              {categories.map(category => (
                <option key={category} value={category}>{category}</option>
              ))}
            </select>
          </div>
          <div className="col-md-2">
            <input
              type="file"
              id="fileUpload"
              style={{ display: 'none' }}
              onChange={handleFileUpload}
            />
            <label
              htmlFor="fileUpload"
              className="btn btn-success w-100"
              style={{ cursor: 'pointer' }}
            >
              Upload New
            </label>
          </div>
        </div>
        
        {/* Upload Progress */}
        {isUploading && (
          <div className="mb-4">
            <div className="progress">
              <div
                className="progress-bar bg-success"
                role="progressbar"
                style={{ width: `${uploadProgress}%` }}
                aria-valuenow={uploadProgress}
                aria-valuemin="0"
                aria-valuemax="100"
              >
                {Math.round(uploadProgress)}%
              </div>
            </div>
            <p className="text-center mt-2">Uploading document...</p>
          </div>
        )}

        {/* Document List */}
        <div className="card shadow-sm">
          <div className="card-header bg-light">
            <div className="row fw-bold">
              <div className="col-md-4">Document Name</div>
              <div className="col-md-2">Category</div>
              <div className="col-md-2">Upload Date</div>
              <div className="col-md-2">Size</div>
              <div className="col-md-2">Actions</div>
            </div>
          </div>
          <div className="card-body p-0">
            {filteredDocuments.length > 0 ? (
              <div className="list-group list-group-flush">
                {filteredDocuments.map((doc) => (
                  <div key={doc.id} className="list-group-item">
                    <div className="row align-items-center">
                      <div className="col-md-4">
                        <i className={`bi ${doc.name.endsWith('.pdf') ? 'bi-file-pdf' : 
                                        doc.name.endsWith('.docx') ? 'bi-file-word' : 
                                        doc.name.endsWith('.xlsx') ? 'bi-file-excel' : 
                                        'bi-file'} me-2 text-success`}></i>
                        {doc.name}
                      </div>
                      <div className="col-md-2">{doc.category}</div>
                      <div className="col-md-2">{doc.uploadDate}</div>
                      <div className="col-md-2">{doc.size}</div>
                      <div className="col-md-2">
                        <button
                          className="btn btn-sm btn-outline-success me-1"
                          title="Download"
                          onClick={() => handleDownload(doc.fileUrl, doc.name)}
                        >
                          <i className="bi bi-download"></i>
                        </button>
                        <button
                          className="btn btn-sm btn-outline-primary me-1"
                          title="Preview"
                          onClick={() => handlePreview(doc.fileUrl)}
                        >
                          <i className="bi bi-eye"></i>
                        </button>
                        <button
                          className="btn btn-sm btn-outline-danger"
                          title="Delete"
                          onClick={() => handleDelete(doc.id)}
                        >
                          <i className="bi bi-trash"></i>
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-4">
                <p className="text-muted">No documents found matching your criteria</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Footer */}
      <footer className="bg-success text-white py-3 text-center mt-auto">
        <p className="mb-0">&copy; 2025 Hunyani Paper and Packaging. All Rights Reserved.</p>
      </footer>
    </>
  );
};

export default DocumentManagement; 