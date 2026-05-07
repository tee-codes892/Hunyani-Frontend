import React, { useState, useEffect, useCallback } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import { getNotice, listNoticesForMe } from './api/notices';
import { motion } from 'framer-motion';
import { FiArrowLeft, FiCalendar, FiUser, FiList, FiUsers, FiBriefcase } from 'react-icons/fi';
import { ToastContainer, toast } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import styled from 'styled-components';
import RoleSidebar from './RoleSidebar';

const PageContainer = styled.div`
  display: flex;
  background-color: #f8f9fa;
  min-height: 100vh;
`;

const ContentContainer = styled.div`
  flex: 1;
  padding: 2rem 0;
`;

const NoticeCard = styled(motion.div)`
  background: white;
  border-radius: 10px;
  box-shadow: 0 4px 15px rgba(0, 0, 0, 0.05);
  padding: 1.5rem;
  margin-bottom: 1.5rem;
  cursor: pointer;
  
  &:hover {
    transform: translateY(-5px);
    box-shadow: 0 10px 20px rgba(0, 0, 0, 0.1);
  }
`;

const NoticeHeader = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 1rem;
`;

const NoticeTitle = styled.h4`
  margin: 0;
  color: #4caf50;
  font-weight: bold;
`;

const NoticeDate = styled.span`
  background-color: #e8f5e9;
  color: #2e7d32;
  padding: 0.3rem 0.8rem;
  border-radius: 20px;
  font-size: 0.85rem;
  display: inline-flex;
  align-items: center;
`;

const AudienceBadge = styled.span`
  display: inline-flex;
  align-items: center;
  padding: 0.2rem 0.6rem;
  border-radius: 20px;
  font-size: 0.75rem;
  margin-top: 0.25rem;
  margin-right: 0.5rem;
`;

const NoticeContent = styled.p`
  margin-bottom: 1rem;
`;

const NoticeFooter = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  color: #757575;
  font-size: 0.9rem;
`;

const PageHeader = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 2rem;
`;

const BackButton = styled(Link)`
  display: inline-flex;
  align-items: center;
  color: #555;
  text-decoration: none;
  font-weight: 500;
  transition: color 0.2s;
  
  &:hover {
    color: #4caf50;
  }
`;

const DetailContainer = styled.div`
  background: white;
  border-radius: 10px;
  box-shadow: 0 4px 15px rgba(0, 0, 0, 0.05);
  padding: 2rem;
`;

const DetailHeader = styled.div`
  border-bottom: 1px solid #eee;
  padding-bottom: 1rem;
  margin-bottom: 1.5rem;
`;

const DetailTitle = styled.h2`
  color: #4caf50;
  margin-bottom: 0.5rem;
`;

const DetailMeta = styled.div`
  display: flex;
  justify-content: space-between;
  margin-bottom: 1rem;
  color: #757575;
  font-size: 0.9rem;
`;

const DetailContent = styled.div`
  font-size: 1.1rem;
  line-height: 1.7;
`;

/**
 * NoticesView - Component for viewing all company notices
 * Supports:
 * - Viewing all notices in a list
 * - Viewing a single notice in detail
 * - Navigation between list and detail views
 * - Filtering notices based on audience (all, department, individual)
 */
const NoticesView = () => {
  const { noticeId } = useParams();
  const navigate = useNavigate();
  const [notices, setNotices] = useState([]);
  const [currentNotice, setCurrentNotice] = useState(null);
  const [loading, setLoading] = useState(true);

  // Fetch all notices or a specific notice (audience filtering is server-side via listNoticesForMe)
  const fetchData = useCallback(async () => {
    try {
      setLoading(true);

      if (noticeId) {
        try {
          const data = await getNotice(noticeId);
          let dateStr = data.date;
          if (data.date?.toDate) dateStr = data.date.toDate().toISOString().split('T')[0];
          else if (typeof data.date === 'string') dateStr = data.date.split('T')[0];
          setCurrentNotice({
            id: data.id,
            ...data,
            date: dateStr,
          });
        } catch {
          toast.error('Notice not found');
          navigate('/notices');
        }
      } else {
        const raw = await listNoticesForMe();
        const noticesData = raw.map((doc) => {
          let dateStr = doc.date;
          if (doc.date?.toDate) dateStr = doc.date.toDate().toISOString().split('T')[0];
          else if (typeof doc.date === 'string') dateStr = doc.date.split('T')[0];
          return { ...doc, date: dateStr };
        });
        setNotices(noticesData);
      }
    } catch (error) {
      console.error('Error fetching notices:', error);
      toast.error('Failed to load notices');
    } finally {
      setLoading(false);
    }
  }, [noticeId, navigate]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleNoticeClick = (id) => {
    navigate(`/notices/${id}`);
  };

  // Helper function to get audience badge/label
  const getAudienceBadge = (audience) => {
    if (!audience) return null;
    
    switch (audience.type) {
      case 'all':
        return (
          <AudienceBadge className="bg-info text-white">
            <FiUsers className="me-1" size={12} /> All Employees
          </AudienceBadge>
        );
      case 'department':
        return (
          <AudienceBadge className="bg-warning text-dark">
            <FiBriefcase className="me-1" size={12} /> {audience.targets.length === 1 
              ? audience.targets[0] 
              : `${audience.targets.length} Departments`}
          </AudienceBadge>
        );
      case 'employee':
        return (
          <AudienceBadge className="bg-secondary text-white">
            <FiUser className="me-1" size={12} /> Targeted
          </AudienceBadge>
        );
      default:
        return null;
    }
  };

  return (
    <PageContainer>
      <RoleSidebar activeKey="notices" />
      <ContentContainer>
      <ToastContainer position="top-right" autoClose={3000} />
      <div className="container">
        {noticeId ? (
          // Single Notice Detail View
          <>
            <PageHeader>
              <BackButton to="/notices">
                <FiArrowLeft className="me-2" /> Back to all notices
              </BackButton>
            </PageHeader>
            
            {loading ? (
              <div className="text-center py-5">
                <div className="spinner-border text-success" role="status">
                  <span className="visually-hidden">Loading notice...</span>
                </div>
                <p className="mt-3 text-muted">Loading notice details...</p>
              </div>
            ) : currentNotice ? (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5 }}
              >
                <DetailContainer>
                  <DetailHeader>
                    <DetailTitle>{currentNotice.title}</DetailTitle>
                    <div className="mb-2">
                      {currentNotice.audience && getAudienceBadge(currentNotice.audience)}
                    </div>
                    <DetailMeta>
                      <span className="d-flex align-items-center">
                        <FiUser className="me-2" /> Posted by: {currentNotice.author}
                      </span>
                      <span className="d-flex align-items-center">
                        <FiCalendar className="me-2" /> {currentNotice.date}
                      </span>
                    </DetailMeta>
                  </DetailHeader>
                  <DetailContent>
                    {currentNotice.content}
                  </DetailContent>
                </DetailContainer>
                
                <div className="mt-4 text-center">
                  <BackButton to="/notices" className="btn btn-outline-success rounded-pill px-4">
                    <FiList className="me-2" /> View All Notices
                  </BackButton>
                </div>
              </motion.div>
            ) : (
              <div className="alert alert-warning">
                Notice not found or has been deleted.
              </div>
            )}
          </>
        ) : (
          // Notices List View
          <>
            <PageHeader>
              <h1 className="display-5 text-success fw-bold">Company Notices</h1>
              <BackButton to="/dashboard">
                <FiArrowLeft className="me-2" /> Back to Dashboard
              </BackButton>
            </PageHeader>
            
            {loading ? (
              <div className="text-center py-5">
                <div className="spinner-border text-success" role="status">
                  <span className="visually-hidden">Loading notices...</span>
                </div>
                <p className="mt-3 text-muted">Loading notices...</p>
              </div>
            ) : notices.length === 0 ? (
              <div className="alert alert-info p-4 text-center">
                <i className="bi bi-info-circle display-6 d-block mb-3"></i>
                <h4>No Notices Available</h4>
                <p className="mb-0">There are currently no company notices to display.</p>
              </div>
            ) : (
              <div className="row">
                {notices.map(notice => (
                  <div className="col-md-6 col-lg-4" key={notice.id}>
                    <NoticeCard
                      onClick={() => handleNoticeClick(notice.id)}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.3 }}
                      whileHover={{ y: -5 }}
                    >
                      <NoticeHeader>
                        <div>
                          <NoticeTitle>{notice.title}</NoticeTitle>
                          {notice.audience && getAudienceBadge(notice.audience)}
                        </div>
                        <NoticeDate>
                          <FiCalendar className="me-1" /> {notice.date}
                        </NoticeDate>
                      </NoticeHeader>
                      <NoticeContent>
                        {notice.content.length > 150 
                          ? `${notice.content.substring(0, 150)}...` 
                          : notice.content
                        }
                      </NoticeContent>
                      <NoticeFooter>
                        <span className="d-flex align-items-center">
                          <FiUser className="me-1" /> {notice.author}
                        </span>
                        <small className="text-success">Click to read more</small>
                      </NoticeFooter>
                    </NoticeCard>
                  </div>
                ))}
              </div>
            )}
          </>
        )}
      </div>
      </ContentContainer>
    </PageContainer>
  );
};

export default NoticesView; 