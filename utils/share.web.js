import { Alert } from './alert';

// The share menu on phones and tablets. Computers copy the text, ready to paste.
export default async function shareText(text) {
  try {
    if (navigator.share && window.matchMedia('(pointer: coarse)').matches) {
      await navigator.share({ text });
    } else {
      await navigator.clipboard.writeText(text);
      Alert.alert('Copied', 'Paste it in a chat to share it.');
    }
  } catch (e) {
    if (e.name === 'AbortError') return; // closed without sharing
    // Browsers only allow the above on https or localhost
    window.prompt('Copy this text to share it:', text);
  }
}
