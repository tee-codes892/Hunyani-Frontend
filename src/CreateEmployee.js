import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Select from 'react-select';
import { createEmployee, getEmployeeByCode, getHodStaff, listEmployees } from './api/employees';
import { ApiError } from './api/client';
import Swal from 'sweetalert2';
import RoleSidebar from './RoleSidebar';

const CreateEmployee = () => {
  const CUSTOM_OPTION = '__custom__';
  const ZIMBABWE_OPTION = 'Zimbabwe';
  const departmentOptions = [
    { value: 'HR', label: 'Human Resources' },
    { value: 'IT', label: 'Information Technology' },
    { value: 'Finance', label: 'Finance' },
    { value: 'Operations', label: 'Operations' },
    { value: 'Marketing', label: 'Marketing' },
    { value: 'Sales', label: 'Sales' },
    { value: 'Administration', label: 'Administration' },
    { value: 'Product', label: 'Product' },
    { value: 'Research', label: 'Research & Development' },
    { value: 'Customer Support', label: 'Customer Support' },
  ];
  const positionOptions = [
    'Manager',
    'Supervisor',
    'Officer',
    'Administrator',
    'Accountant',
    'Developer',
    'Analyst',
    'Assistant',
  ];

  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [step, setStep] = useState(1);
  const [generatingId, setGeneratingId] = useState(false);
  const [hodOptions, setHodOptions] = useState([]);
  const [reportingManagerOptions, setReportingManagerOptions] = useState([]);
  const [isCustomNationality, setIsCustomNationality] = useState(false);
  const [isCustomDepartment, setIsCustomDepartment] = useState(false);
  const [isCustomPosition, setIsCustomPosition] = useState(false);
  const [isCustomReportingManager, setIsCustomReportingManager] = useState(false);
  const [formData, setFormData] = useState({
    // Personal Information
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    dateOfBirth: '',
    gender: '',
    maritalStatus: '',
    nationality: '',
    idNumber: '',

    // Employment Details
    type: 'other',
    role: 'employee',
    hodId: '',
    employeeId: '',
    department: '',
    position: '',
    startDate: '',
    employmentStatus: '',
    employmentType: '',
    contractNumber: '',
    fromDate: '',
    toDate: '',
    reportingManager: '',
    workLocation: '',
    grossSalary: '',
    grade: '',

    // Contact Information
    homeAddress: '',
    town: '',
    city: '',
    country: '',

    // Emergency Contact
    emergencyContact: '',
    emergencyRelationship: '',
    emergencyPhone: '',

    // Education & Qualifications
    educationQualifications: [{
      education: '',
      institution: '',
      graduationYear: ''
    }],

    // Banking Information
    bankName: '',
    accountNumber: '',
    bankBranch: '',

    // Additional Information
    skills: '',
    notes: ''
  });

  const totalSteps = 6;

  const selectedHodOption = useMemo(
    () => hodOptions.find((option) => option.value === formData.hodId) || null,
    [formData.hodId, hodOptions]
  );

  useEffect(() => {
    const loadSupportData = async () => {
      try {
        const [employees, hods] = await Promise.all([listEmployees(), getHodStaff()]);
        const managerNames = employees
          .map((employee) => {
            const fullName = `${employee.firstName || ''} ${employee.lastName || ''}`.trim();
            if (fullName) return fullName;
            if (employee.employeeId) return employee.employeeId;
            return '';
          })
          .filter(Boolean);

        setReportingManagerOptions(Array.from(new Set(managerNames)));
        setHodOptions(
          hods.map((hod) => ({
            value: hod.id,
            label: `${hod.firstName} ${hod.lastName} (${hod.department || 'No Department'})`,
            department: hod.department || '',
            employeeId: hod.employeeId || '',
            email: hod.email || '',
            position: hod.position || '',
          }))
        );
      } catch (error) {
        console.error('Error loading form support data:', error);
      }
    };

    loadSupportData();
  }, []);

  const handleChange = (e) => {
    const { name, value } = e.target;
    if (name === 'type' && value !== 'contract') {
      setFormData({
        ...formData,
        type: value,
        contractNumber: '',
        fromDate: '',
        toDate: '',
      });
      return;
    }
    if (name === 'role' && value !== 'employee') {
      setFormData({
        ...formData,
        role: value,
        hodId: '',
      });
      return;
    }
    setFormData({
      ...formData,
      [name]: value
    });
  };

  // Handle education fields
  const handleEducationChange = (index, e) => {
    const { name, value } = e.target;
    const updatedQualifications = [...formData.educationQualifications];
    updatedQualifications[index] = {
      ...updatedQualifications[index],
      [name]: value
    };

    setFormData({
      ...formData,
      educationQualifications: updatedQualifications
    });
  };

  // Add new education field
  const addEducationField = () => {
    setFormData({
      ...formData,
      educationQualifications: [
        ...formData.educationQualifications,
        { education: '', institution: '', graduationYear: '' }
      ]
    });
  };

  // Remove education field
  const removeEducationField = (index) => {
    if (formData.educationQualifications.length === 1) return;

    const updatedQualifications = [...formData.educationQualifications];
    updatedQualifications.splice(index, 1);

    setFormData({
      ...formData,
      educationQualifications: updatedQualifications
    });
  };

  // Generate a unique employee ID in format H2025XXXXX
  const generateEmployeeId = async () => {
    setGeneratingId(true);
    try {
      const maxAttempts = 5;
      for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
        // Get the current year
        const year = new Date().getFullYear();

        // Generate a random number between 100 and 999
        const randomNum = Math.floor(Math.random() * 900) + 100;

        // Generate a letter at the end (A-Z)
        const randomLetter = String.fromCharCode(65 + Math.floor(Math.random() * 26));

        // Create the ID
        const newId = `H${year}${randomNum}${randomLetter}`;

        try {
          await getEmployeeByCode(newId);
          // Existing ID found; try another candidate.
        } catch (err) {
          if (err instanceof ApiError && err.status === 404) {
            setFormData((prev) => ({
              ...prev,
              employeeId: newId,
            }));
            return;
          }

          if (err instanceof ApiError && (err.status === 401 || err.status === 403)) {
            // Allow generation even when uniqueness check is blocked by auth.
            setFormData((prev) => ({
              ...prev,
              employeeId: newId,
            }));
            await Swal.fire({
              icon: 'warning',
              title: 'Employee ID Generated',
              text: 'Generated an ID, but could not verify uniqueness because your session is not authorized.',
            });
            return;
          }

          throw err;
        }
      }

      throw new Error('Unable to generate a unique employee ID after several attempts.');
    } catch (error) {
      console.error("Error generating employee ID:", error);
      await Swal.fire({
        icon: 'error',
        title: 'Employee ID Generation Failed',
        text: 'Failed to generate employee ID. Please try again or enter manually.',
      });
    } finally {
      setGeneratingId(false);
    }
  };

  const nextStep = () => {
    setStep(step + 1);
    window.scrollTo(0, 0);
  };

  const prevStep = () => {
    setStep(step - 1);
    window.scrollTo(0, 0);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      const employeeData = {
        ...formData,
        createdAt: new Date().toISOString(),
      };

      if (employeeData.role !== 'employee') {
        delete employeeData.hodId;
      }

      if (employeeData.type !== 'contract') {
        delete employeeData.contractNumber;
        delete employeeData.fromDate;
        delete employeeData.toDate;
      }

      await createEmployee(employeeData);

      await Swal.fire({
        icon: 'success',
        title: 'Employee Created',
        text: 'Employee created successfully!',
      });
      navigate('/manage-employees');
    } catch (error) {
      console.error('Error creating employee:', error);
      await Swal.fire({
        icon: 'error',
        title: 'Create Employee Failed',
        text: 'Failed to create employee. Please try again.',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = () => {
    navigate('/dashboard');
  };

  // Step validation
  const validateStep = (currentStep) => {
    switch (currentStep) {
      case 1: // Personal Information
        return formData.firstName && formData.lastName && formData.email && formData.phone;
      case 2: // Employment Details
        return formData.employeeId && formData.department && formData.position &&
          formData.startDate && formData.employmentStatus && formData.employmentType &&
          formData.type &&
          formData.role &&
          (formData.role !== 'employee' || formData.hodId) &&
          (formData.type !== 'contract' || (formData.contractNumber && formData.fromDate && formData.toDate));
      case 3: // Contact Information
        return formData.homeAddress && formData.town && formData.city && formData.country;
      case 4: // Emergency Contact
        return formData.emergencyContact && formData.emergencyPhone;
      default:
        return true;
    }
  };

  // Progress bar steps
  const steps = [
    { title: "Personal", subtitle: "Basic Info" },
    { title: "Employment", subtitle: "Job Details" },
    { title: "Contact", subtitle: "Address" },
    { title: "Emergency", subtitle: "Contacts" },
    { title: "Education", subtitle: "Qualifications" },
    { title: "Financial", subtitle: "& Review" }
  ];

  // Render step content
  const renderStepContent = () => {
    switch (step) {
      case 1:
        return (
          <>
            <h5 className="mb-4 text-primary">Personal Information</h5>
            <div className="row mb-3">
              <div className="col-md-6">
                <label htmlFor="firstName" className="form-label">First Name*</label>
                <input
                  type="text"
                  className="form-control"
                  id="firstName"
                  name="firstName"
                  value={formData.firstName}
                  onChange={handleChange}
                  required
                />
              </div>
              <div className="col-md-6">
                <label htmlFor="lastName" className="form-label">Last Name*</label>
                <input
                  type="text"
                  className="form-control"
                  id="lastName"
                  name="lastName"
                  value={formData.lastName}
                  onChange={handleChange}
                  required
                />
              </div>
            </div>

            <div className="row mb-3">
              <div className="col-md-6">
                <label htmlFor="email" className="form-label">Email*</label>
                <input
                  type="email"
                  className="form-control"
                  id="email"
                  name="email"
                  value={formData.email}
                  onChange={handleChange}
                  required
                />
              </div>
              <div className="col-md-6">
                <label htmlFor="phone" className="form-label">Phone Number*</label>
                <input
                  type="tel"
                  className="form-control"
                  id="phone"
                  name="phone"
                  value={formData.phone}
                  onChange={handleChange}
                  required
                />
              </div>
            </div>

            <div className="row mb-3">
              <div className="col-md-4">
                <label htmlFor="dateOfBirth" className="form-label">Date of Birth*</label>
                <input
                  type="date"
                  className="form-control"
                  id="dateOfBirth"
                  name="dateOfBirth"
                  value={formData.dateOfBirth}
                  onChange={handleChange}
                  required
                />
              </div>
              <div className="col-md-4">
                <label htmlFor="gender" className="form-label">Gender*</label>
                <select
                  className="form-select"
                  id="gender"
                  name="gender"
                  value={formData.gender}
                  onChange={handleChange}
                  required
                >
                  <option value="">Select Gender</option>
                  <option value="Male">Male</option>
                  <option value="Female">Female</option>
                  <option value="Other">Other</option>
                  <option value="Prefer not to say">Prefer not to say</option>
                </select>
              </div>
              <div className="col-md-4">
                <label htmlFor="maritalStatus" className="form-label">Marital Status</label>
                <select
                  className="form-select"
                  id="maritalStatus"
                  name="maritalStatus"
                  value={formData.maritalStatus}
                  onChange={handleChange}
                >
                  <option value="">Select Status</option>
                  <option value="Single">Single</option>
                  <option value="Married">Married</option>
                  <option value="Divorced">Divorced</option>
                  <option value="Widowed">Widowed</option>
                </select>
              </div>
            </div>

            <div className="row mb-3">
              <div className="col-md-6">
                <label htmlFor="nationality" className="form-label">Nationality</label>
                <select
                  className="form-select"
                  id="nationality"
                  value={isCustomNationality ? CUSTOM_OPTION : formData.nationality}
                  onChange={(e) => {
                    const selectedValue = e.target.value;
                    if (selectedValue === CUSTOM_OPTION) {
                      setIsCustomNationality(true);
                      setFormData({
                        ...formData,
                        nationality: '',
                      });
                      return;
                    }
                    setIsCustomNationality(false);
                    setFormData({
                      ...formData,
                      nationality: selectedValue,
                    });
                  }}
                >
                  <option value="">Select Nationality</option>
                  <option value={ZIMBABWE_OPTION}>{ZIMBABWE_OPTION}</option>
                  <option value={CUSTOM_OPTION}>Other (Type Manually)</option>
                </select>
                {isCustomNationality && (
                  <input
                    type="text"
                    className="form-control mt-2"
                    name="nationality"
                    value={formData.nationality}
                    onChange={handleChange}
                    placeholder="Type nationality"
                  />
                )}
              </div>
              <div className="col-md-6">
                <label htmlFor="idNumber" className="form-label">ID/Passport Number*</label>
                <input
                  type="text"
                  className="form-control"
                  id="idNumber"
                  name="idNumber"
                  value={formData.idNumber}
                  onChange={handleChange}
                  required
                />
              </div>
            </div>
          </>
        );
      case 2:
        return (
          <>
            <h5 className="mb-4 text-primary">Employment Details</h5>
            <div className="row mb-3">
              <div className="col-md-6">
                <label htmlFor="employeeId" className="form-label">Employee ID*</label>
                <div className="input-group">
                  <input
                    type="text"
                    className="form-control"
                    id="employeeId"
                    name="employeeId"
                    value={formData.employeeId}
                    onChange={handleChange}
                    required
                  />
                  <button
                    type="button"
                    className="btn btn-outline-secondary"
                    onClick={generateEmployeeId}
                    disabled={generatingId}
                  >
                    {generatingId ? 'Generating...' : 'Auto-Generate'}
                  </button>
                </div>
                <small className="form-text text-muted">Format: HYYYY###X (Hunyani, Year, Number, Letter)</small>
              </div>
              <div className="col-md-6">
                <label htmlFor="department" className="form-label">Department*</label>
                <select
                  className="form-select"
                  id="department"
                  value={isCustomDepartment ? CUSTOM_OPTION : formData.department}
                  onChange={(e) => {
                    const selectedValue = e.target.value;
                    if (selectedValue === CUSTOM_OPTION) {
                      setIsCustomDepartment(true);
                      setFormData({
                        ...formData,
                        department: '',
                      });
                      return;
                    }
                    setIsCustomDepartment(false);
                    setFormData({
                      ...formData,
                      department: selectedValue,
                    });
                  }}
                  required
                >
                  <option value="">Select Department</option>
                  {departmentOptions.map((departmentOption) => (
                    <option key={departmentOption.value} value={departmentOption.value}>
                      {departmentOption.label}
                    </option>
                  ))}
                  <option value={CUSTOM_OPTION}>Other (Type Manually)</option>
                </select>
                {isCustomDepartment && (
                  <input
                    type="text"
                    className="form-control mt-2"
                    name="department"
                    value={formData.department}
                    onChange={handleChange}
                    placeholder="Type department"
                    required
                  />
                )}
              </div>
            </div>

            <div className="row mb-3">
              <div className="col-md-6">
                <label htmlFor="position" className="form-label">Position*</label>
                <select
                  className="form-select"
                  id="position"
                  value={isCustomPosition ? CUSTOM_OPTION : formData.position}
                  onChange={(e) => {
                    const selectedValue = e.target.value;
                    if (selectedValue === CUSTOM_OPTION) {
                      setIsCustomPosition(true);
                      setFormData({
                        ...formData,
                        position: '',
                      });
                      return;
                    }
                    setIsCustomPosition(false);
                    setFormData({
                      ...formData,
                      position: selectedValue,
                    });
                  }}
                  required
                >
                  <option value="">Select Position</option>
                  {positionOptions.map((positionOption) => (
                    <option key={positionOption} value={positionOption}>
                      {positionOption}
                    </option>
                  ))}
                  <option value={CUSTOM_OPTION}>Other (Type Manually)</option>
                </select>
                {isCustomPosition && (
                  <input
                    type="text"
                    className="form-control mt-2"
                    name="position"
                    value={formData.position}
                    onChange={handleChange}
                    placeholder="Type position"
                    required
                  />
                )}
              </div>
              <div className="col-md-6">
                <label htmlFor="startDate" className="form-label">Start Date*</label>
                <input
                  type="date"
                  className="form-control"
                  id="startDate"
                  name="startDate"
                  value={formData.startDate}
                  onChange={handleChange}
                  required
                />
              </div>
            </div>

            <div className="row mb-3">
              <div className="col-md-4">
                <label htmlFor="type" className="form-label">Employee Type*</label>
                <select
                  className="form-select"
                  id="type"
                  name="type"
                  value={formData.type}
                  onChange={handleChange}
                  required
                >
                  <option value="other">Other</option>
                  <option value="permanent">Permanent</option>
                  <option value="contract">Contract</option>
                </select>
              </div>
              <div className="col-md-6">
                <label htmlFor="employmentStatus" className="form-label">Employment Status*</label>
                <select
                  className="form-select"
                  id="employmentStatus"
                  name="employmentStatus"
                  value={formData.employmentStatus}
                  onChange={handleChange}
                  required
                >
                  <option value="">Select Status</option>
                  <option value="Permanent">Permanent</option>
                  <option value="Contract">Contract</option>
                  <option value="Attachee">Attachee</option>
                  <option value="Apprentice">Apprentice</option>
                </select>
              </div>
              <div className="col-md-6">
                <label htmlFor="employmentType" className="form-label">Employment Type*</label>
                <select
                  className="form-select"
                  id="employmentType"
                  name="employmentType"
                  value={formData.employmentType}
                  onChange={handleChange}
                  required
                >
                  <option value="">Select Type</option>
                  <option value="Full-time">Full-time</option>
                  <option value="Part-time">Part-time</option>
                </select>
              </div>
            </div>

            <div className="row mb-3">
              <div className="col-md-6">
                <label htmlFor="role" className="form-label">Role*</label>
                <select
                  className="form-select"
                  id="role"
                  name="role"
                  value={formData.role}
                  onChange={handleChange}
                  required
                >
                  <option value="hr">HR</option>
                  <option value="hod">HOD</option>
                  <option value="employee">Employee</option>
                  <option value="wages">Wages</option>
                </select>
              </div>
              <div className="col-md-6">
                <small className="form-text text-muted">
                  Only HR opens the HR dashboard. HOD, Employee, and Wages open the employee dashboard.
                </small>
              </div>
            </div>

            {formData.type === 'contract' && (
              <div className="row mb-3">
                <div className="col-md-4">
                  <label htmlFor="contractNumber" className="form-label">Contract Number*</label>
                  <input
                    type="text"
                    className="form-control"
                    id="contractNumber"
                    name="contractNumber"
                    value={formData.contractNumber}
                    onChange={handleChange}
                    required
                  />
                </div>
                <div className="col-md-4">
                  <label htmlFor="fromDate" className="form-label">From Date*</label>
                  <input
                    type="date"
                    className="form-control"
                    id="fromDate"
                    name="fromDate"
                    value={formData.fromDate}
                    onChange={handleChange}
                    required
                  />
                </div>
                <div className="col-md-4">
                  <label htmlFor="toDate" className="form-label">To Date*</label>
                  <input
                    type="date"
                    className="form-control"
                    id="toDate"
                    name="toDate"
                    value={formData.toDate}
                    onChange={handleChange}
                    required
                  />
                </div>
              </div>
            )}

            <div className="row mb-3">
              <div className="col-md-6">
                <label htmlFor="reportingManager" className="form-label">Reporting Manager</label>
                {formData.role === 'employee' ? (
                  <>
                    <Select
                      inputId="hodId"
                      classNamePrefix="react-select"
                      options={hodOptions}
                      value={selectedHodOption}
                      onChange={(selectedOption) => {
                        setFormData((prev) => ({
                          ...prev,
                          hodId: selectedOption?.value || '',
                        }));
                      }}
                      placeholder="Select assigned HOD"
                      isDisabled={hodOptions.length === 0}
                      isClearable
                    />
                    <small className="form-text text-muted">
                      Employee role requires an existing HOD.
                    </small>
                    {hodOptions.length === 0 && (
                      <small className="form-text text-danger d-block mt-1">
                        No HOD exists yet. Create/select an HOD first.
                      </small>
                    )}
                  </>
                ) : (
                  <>
                    <select
                      className="form-select"
                      id="reportingManager"
                      value={isCustomReportingManager ? CUSTOM_OPTION : formData.reportingManager}
                      onChange={(e) => {
                        const selectedValue = e.target.value;
                        if (selectedValue === CUSTOM_OPTION) {
                          setIsCustomReportingManager(true);
                          setFormData({
                            ...formData,
                            reportingManager: '',
                          });
                          return;
                        }
                        setIsCustomReportingManager(false);
                        setFormData({
                          ...formData,
                          reportingManager: selectedValue,
                        });
                      }}
                    >
                      <option value="">Select Reporting Manager</option>
                      {reportingManagerOptions.map((managerName) => (
                        <option key={managerName} value={managerName}>
                          {managerName}
                        </option>
                      ))}
                      <option value={CUSTOM_OPTION}>Type Manually</option>
                    </select>
                    {isCustomReportingManager && (
                      <input
                        type="text"
                        className="form-control mt-2"
                        name="reportingManager"
                        value={formData.reportingManager}
                        onChange={handleChange}
                        placeholder="Type reporting manager"
                      />
                    )}
                  </>
                )}
              </div>
              <div className="col-md-6">
                <label htmlFor="grade" className="form-label">Grade</label>
                <input
                  type="text"
                  className="form-control"
                  id="grade"
                  name="grade"
                  value={formData.grade}
                  onChange={handleChange}
                />
              </div>
            </div>

            <div className="row mb-3">
              <div className="col-md-6">
                <label htmlFor="workLocation" className="form-label">Work Location</label>
                <input
                  type="text"
                  className="form-control"
                  id="workLocation"
                  name="workLocation"
                  value={formData.workLocation}
                  onChange={handleChange}
                />
              </div>
              <div className="col-md-6">
                <label htmlFor="grossSalary" className="form-label">Gross Salary</label>
                <input
                  type="text"
                  className="form-control"
                  id="grossSalary"
                  name="grossSalary"
                  value={formData.grossSalary}
                  onChange={handleChange}
                />
              </div>
            </div>
          </>
        );
      case 3:
        return (
          <>
            <h5 className="mb-4 text-primary">Contact Information</h5>
            <div className="row mb-3">
              <div className="col-md-12">
                <label htmlFor="homeAddress" className="form-label">Home Address*</label>
                <textarea
                  className="form-control"
                  id="homeAddress"
                  name="homeAddress"
                  rows="2"
                  value={formData.homeAddress}
                  onChange={handleChange}
                  required
                ></textarea>
              </div>
            </div>

            <div className="row mb-3">
              <div className="col-md-4">
                <label htmlFor="town" className="form-label">Town*</label>
                <input
                  type="text"
                  className="form-control"
                  id="town"
                  name="town"
                  value={formData.town}
                  onChange={handleChange}
                  required
                />
              </div>
              <div className="col-md-4">
                <label htmlFor="city" className="form-label">City*</label>
                <input
                  type="text"
                  className="form-control"
                  id="city"
                  name="city"
                  value={formData.city}
                  onChange={handleChange}
                  required
                />
              </div>
              <div className="col-md-4">
                <label htmlFor="country" className="form-label">Country*</label>
                <input
                  type="text"
                  className="form-control"
                  id="country"
                  name="country"
                  value={formData.country}
                  onChange={handleChange}
                  required
                />
              </div>
            </div>
          </>
        );
      case 4:
        return (
          <>
            <h5 className="mb-4 text-primary">Emergency Contact</h5>
            <div className="row mb-4">
              <div className="col-md-4">
                <label htmlFor="emergencyContact" className="form-label">Emergency Contact Name*</label>
                <input
                  type="text"
                  className="form-control"
                  id="emergencyContact"
                  name="emergencyContact"
                  value={formData.emergencyContact}
                  onChange={handleChange}
                  required
                />
              </div>
              <div className="col-md-4">
                <label htmlFor="emergencyRelationship" className="form-label">Relationship*</label>
                <input
                  type="text"
                  className="form-control"
                  id="emergencyRelationship"
                  name="emergencyRelationship"
                  value={formData.emergencyRelationship}
                  onChange={handleChange}
                  required
                />
              </div>
              <div className="col-md-4">
                <label htmlFor="emergencyPhone" className="form-label">Emergency Contact Phone*</label>
                <input
                  type="tel"
                  className="form-control"
                  id="emergencyPhone"
                  name="emergencyPhone"
                  value={formData.emergencyPhone}
                  onChange={handleChange}
                  required
                />
              </div>
            </div>
          </>
        );
      case 5:
        return (
          <>
            <h5 className="mb-4 text-primary">Education & Qualifications</h5>
            {formData.educationQualifications.map((qualification, index) => (
              <div key={index} className="mb-4 p-3 border rounded">
                <div className="d-flex justify-content-between mb-2">
                  <h6>Qualification #{index + 1}</h6>
                  {formData.educationQualifications.length > 1 && (
                    <button
                      type="button"
                      className="btn btn-sm btn-outline-danger"
                      onClick={() => removeEducationField(index)}
                    >
                      <i className="bi bi-trash"></i> Remove
                    </button>
                  )}
                </div>
                <div className="row mb-3">
                  <div className="col-md-4">
                    <label htmlFor={`education-${index}`} className="form-label">Education Level</label>
                    <select
                      className="form-select"
                      id={`education-${index}`}
                      name="education"
                      value={qualification.education}
                      onChange={(e) => handleEducationChange(index, e)}
                    >
                      <option value="">Select Education</option>
                      <option value="High School">High School</option>
                      <option value="Certificate">Certificate</option>
                      <option value="Diploma">Diploma</option>
                      <option value="Associate's Degree">Associate's Degree</option>
                      <option value="Bachelor's Degree">Bachelor's Degree</option>
                      <option value="Master's Degree">Master's Degree</option>
                      <option value="Doctorate">Doctorate</option>
                    </select>
                  </div>
                  <div className="col-md-4">
                    <label htmlFor={`institution-${index}`} className="form-label">Institution</label>
                    <input
                      type="text"
                      className="form-control"
                      id={`institution-${index}`}
                      name="institution"
                      value={qualification.institution}
                      onChange={(e) => handleEducationChange(index, e)}
                    />
                  </div>
                  <div className="col-md-4">
                    <label htmlFor={`graduationYear-${index}`} className="form-label">Graduation Year</label>
                    <input
                      type="text"
                      className="form-control"
                      id={`graduationYear-${index}`}
                      name="graduationYear"
                      value={qualification.graduationYear}
                      onChange={(e) => handleEducationChange(index, e)}
                    />
                  </div>
                </div>
              </div>
            ))}

            <div className="mb-3">
              <button
                type="button"
                className="btn btn-outline-success"
                onClick={addEducationField}
              >
                <i className="bi bi-plus-circle"></i> Add Another Qualification
              </button>
            </div>

            <div className="row mb-3">
              <div className="col-md-12">
                <label htmlFor="skills" className="form-label">Skills</label>
                <textarea
                  className="form-control"
                  id="skills"
                  name="skills"
                  rows="3"
                  value={formData.skills}
                  onChange={handleChange}
                ></textarea>
                <small className="form-text text-muted">Separate skills with commas</small>
              </div>
            </div>
          </>
        );
      case 6:
        return (
          <>
            <h5 className="mb-4 text-primary">Banking Information & Final Review</h5>
            <div className="row mb-4">
              <div className="col-md-4">
                <label htmlFor="bankName" className="form-label">Bank Name</label>
                <input
                  type="text"
                  className="form-control"
                  id="bankName"
                  name="bankName"
                  value={formData.bankName}
                  onChange={handleChange}
                />
              </div>
              <div className="col-md-4">
                <label htmlFor="accountNumber" className="form-label">Account Number</label>
                <input
                  type="text"
                  className="form-control"
                  id="accountNumber"
                  name="accountNumber"
                  value={formData.accountNumber}
                  onChange={handleChange}
                />
              </div>
              <div className="col-md-4">
                <label htmlFor="bankBranch" className="form-label">Bank Branch</label>
                <input
                  type="text"
                  className="form-control"
                  id="bankBranch"
                  name="bankBranch"
                  value={formData.bankBranch}
                  onChange={handleChange}
                />
              </div>
            </div>

            <div className="row mb-3">
              <div className="col-md-12">
                <label htmlFor="notes" className="form-label">Additional Notes</label>
                <textarea
                  className="form-control"
                  id="notes"
                  name="notes"
                  rows="3"
                  value={formData.notes}
                  onChange={handleChange}
                ></textarea>
              </div>
            </div>

            <div className="mt-4 p-3 bg-light rounded">
              <h6 className="mb-3">Employee Summary</h6>
              <div className="row">
                <div className="col-md-6">
                  <p><strong>Name:</strong> {formData.firstName} {formData.lastName}</p>
                  <p><strong>Email:</strong> {formData.email}</p>
                  <p><strong>Phone:</strong> {formData.phone}</p>
                  <p><strong>Position:</strong> {formData.position}</p>
                  <p><strong>Department:</strong> {formData.department}</p>
                </div>
                <div className="col-md-6">
                  <p><strong>Employee ID:</strong> {formData.employeeId}</p>
                  <p><strong>Start Date:</strong> {formData.startDate}</p>
                  <p><strong>Employment Status:</strong> {formData.employmentStatus}</p>
                  <p><strong>Employment Type:</strong> {formData.employmentType}</p>
                  <p><strong>Type:</strong> {formData.type}</p>
                  <p><strong>Role:</strong> {formData.role}</p>
                  {formData.role === 'hod' && (
                    <p><strong>HOD of:</strong> {formData.department}</p>
                  )}
                  {formData.role === 'employee' && selectedHodOption && (
                    <p><strong>Assigned HOD:</strong> {selectedHodOption.label}</p>
                  )}
                  {formData.type === 'contract' && (
                    <>
                      <p><strong>Contract Number:</strong> {formData.contractNumber}</p>
                      <p><strong>From Date:</strong> {formData.fromDate}</p>
                      <p><strong>To Date:</strong> {formData.toDate}</p>
                    </>
                  )}
                  <p><strong>Grade:</strong> {formData.grade}</p>
                  <p><strong>Gross Salary:</strong> {formData.grossSalary}</p>
                </div>
              </div>
            </div>
          </>
        );
      default:
        return null;
    }
  };

  return (
    <div style={{ display: 'flex', minHeight: '100vh', background: '#f5f5f5' }}>
      <RoleSidebar activeKey="employee-records" />
      <div className="container py-4" style={{ flex: 1 }}>
      <div className="row justify-content-center">
        <div className="col-md-10">
          <div className="card shadow">
            <div className="card-header bg-success text-white py-3">
              <h3 className="mb-0">Create New Employee</h3>
            </div>

            {/* Progress Bar */}
            <div className="card-body border-bottom bg-light py-3">
              <div className="d-flex justify-content-between mb-0">
                {steps.map((stepItem, index) => (
                  <div
                    key={index}
                    className={`text-center position-relative ${index + 1 === step ? 'fw-bold' : ''} ${index + 1 < step ? 'text-success' : 'text-muted'}`}
                    style={{ width: `${100 / totalSteps}%` }}
                  >
                    <div
                      className={`rounded-circle d-inline-flex align-items-center justify-content-center mb-1 ${index + 1 === step ? 'bg-success text-white' : index + 1 < step ? 'bg-success text-white' : 'bg-light'}`}
                      style={{ width: '35px', height: '35px', border: '1px solid #ced4da' }}
                    >
                      {index + 1 < step ? '✓' : index + 1}
                    </div>
                    <div className="mt-1 d-none d-md-block">
                      <div className="small">{stepItem.title}</div>
                      <div className="small text-muted">{stepItem.subtitle}</div>
                    </div>
                    {index < totalSteps - 1 && (
                      <div className="position-absolute" style={{ top: '17px', left: '100%', width: '100%', height: '2px', background: index + 1 < step ? '#4caf50' : '#e9ecef', transform: 'translateX(-50%)' }}>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>

            <div className="card-body p-4">
              <form onSubmit={step === totalSteps ? handleSubmit : (e) => { e.preventDefault(); nextStep(); }}>
                {renderStepContent()}

                <div className="d-flex justify-content-between mt-4">
                  <div>
                    {step > 1 && (
                      <button
                        type="button"
                        className="btn btn-outline-secondary"
                        onClick={prevStep}
                      >
                        <i className="bi bi-arrow-left me-1"></i> Previous
                      </button>
                    )}
                  </div>

                  <div>
                    <button
                      type="button"
                      className="btn btn-secondary me-2"
                      onClick={handleCancel}
                    >
                      Cancel
                    </button>

                    {step < totalSteps ? (
                      <button
                        type="submit"
                        className="btn btn-success"
                        disabled={!validateStep(step)}
                      >
                        Next <i className="bi bi-arrow-right ms-1"></i>
                      </button>
                    ) : (
                      <button
                        type="submit"
                        className="btn btn-success"
                        disabled={loading}
                      >
                        {loading ? 'Creating...' : 'Create Employee'}
                      </button>
                    )}
                  </div>
                </div>
              </form>
            </div>
          </div>
        </div>
      </div>
      </div>
    </div>
  );
};

export default CreateEmployee; 