import { Share } from 'react-native';
import { Alert } from './alert';

// Opens the phone's own share menu. The web version is share.web.js.
export default function shareText(message) {
  Share.share({ message }).catch((e) => {
    console.warn('Could not share:', e);
    Alert.alert('Not shared', 'Please try again.');
  });
}
