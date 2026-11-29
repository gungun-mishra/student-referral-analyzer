import { useAuth } from '../context/AuthContext';
import Referrals from './Referrals';
import SmartInbox from './SmartInbox';

// Employees get the smart inbox; students get the request form + their sent requests.
export default function ReferralsPage() {
  const { user } = useAuth();
  return user.role === 'employee' ? <SmartInbox /> : <Referrals />;
}
