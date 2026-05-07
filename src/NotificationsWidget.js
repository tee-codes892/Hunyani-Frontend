import React, { useEffect, useState } from 'react';
import styled from 'styled-components';
import { listNotifications, markNotificationRead } from './api/notifications';

const Container = styled.div`
  background: white;
  border-radius: 8px;
  box-shadow: 0 2px 10px rgba(0, 0, 0, 0.1);
  padding: 16px;
  margin-bottom: 20px;
`;

const TitleRow = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 12px;
`;

const Title = styled.h3`
  margin: 0;
  font-size: 16px;
  color: #333;
`;

const RefreshButton = styled.button`
  background: none;
  border: 1px solid #e0e0e0;
  border-radius: 6px;
  padding: 6px 10px;
  cursor: pointer;
`;

const Item = styled.div`
  padding: 10px 0;
  border-top: 1px solid #f0f0f0;
`;

const ItemTitle = styled.div`
  font-weight: ${props => (props.unread ? '700' : '600')};
  color: #222;
`;

const ItemMeta = styled.div`
  font-size: 12px;
  color: #666;
  margin-top: 4px;
  display: flex;
  gap: 10px;
  align-items: center;
`;

const MarkRead = styled.button`
  background: #4caf50;
  color: white;
  border: none;
  border-radius: 6px;
  padding: 4px 8px;
  cursor: pointer;
`;

const Empty = styled.div`
  color: #666;
  font-size: 14px;
`;

function formatDate(value) {
  if (!value) return '';
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? '' : d.toLocaleString();
}

const NotificationsWidget = ({ limit = 10 }) => {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchItems = async () => {
    setLoading(true);
    try {
      const data = await listNotifications(limit);
      setItems(data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchItems();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const handleMarkRead = async (id) => {
    await markNotificationRead(id);
    await fetchItems();
  };

  return (
    <Container>
      <TitleRow>
        <Title>Notifications</Title>
        <RefreshButton onClick={fetchItems} disabled={loading}>
          {loading ? 'Loading…' : 'Refresh'}
        </RefreshButton>
      </TitleRow>

      {items.length === 0 ? (
        <Empty>No notifications yet.</Empty>
      ) : (
        items.map((n) => (
          <Item key={n.id}>
            <ItemTitle unread={!n.read_at}>{n.data?.title || 'Notification'}</ItemTitle>
            <div>{n.data?.message || ''}</div>
            <ItemMeta>
              <span>{formatDate(n.created_at)}</span>
              {!n.read_at && <MarkRead onClick={() => handleMarkRead(n.id)}>Mark read</MarkRead>}
            </ItemMeta>
          </Item>
        ))
      )}
    </Container>
  );
};

export default NotificationsWidget;

