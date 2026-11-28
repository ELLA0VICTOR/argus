import { useLocalSearchParams } from 'expo-router';
import { useEffect } from 'react';
import { useAlertRoute } from '../../components/app-providers';
import { alertIdFromUrl } from '../../src/sentinel/rules';

export default function AlertRoute() {
  const { id } = useLocalSearchParams<{ id?: string | string[] }>();
  const deliver = useAlertRoute();
  useEffect(() => {
    const alertId = typeof id === 'string' ? alertIdFromUrl(`argus://alert/${id}`) : null;
    if (alertId) deliver(alertId);
  }, [id, deliver]);
  return null;
}
