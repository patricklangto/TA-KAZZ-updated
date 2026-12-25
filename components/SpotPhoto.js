// components/SpotPhoto.js
import React, { useEffect, useState } from 'react';
import { Image, Modal, StyleSheet, TouchableOpacity } from 'react-native';
import { useRoutes } from '../context/RouteContext';

// A saved spot's landmark photo. A tap shows the whole photo.
export default function SpotPhoto({ spot }) {
  const { getPhoto } = useRoutes();
  const [photo, setPhoto] = useState(null);
  const [full, setFull] = useState(false);

  useEffect(() => {
    let current = true;
    setPhoto(null);
    getPhoto(spot.id)
      .then((data) => { if (current && data) setPhoto({ uri: `data:image/jpeg;base64,${data}` }); })
      .catch((e) => console.error('Error loading photo:', e));
    return () => { current = false; };
  }, [spot.id, spot.photoAt]);

  if (!photo) return null;
  return (
    <>
      <TouchableOpacity onPress={() => setFull(true)} accessibilityRole="button" accessibilityLabel="Show the whole photo">
        <Image source={photo} style={styles.photo} />
      </TouchableOpacity>
      <Modal visible={full} transparent animationType="fade" onRequestClose={() => setFull(false)}>
        <TouchableOpacity style={styles.full} activeOpacity={1} onPress={() => setFull(false)} accessibilityLabel="Close photo">
          <Image source={photo} style={{ width: '100%', height: '100%' }} resizeMode="contain" />
        </TouchableOpacity>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  photo: { width: '100%', height: 130, borderRadius: 12 },
  full: { flex: 1, backgroundColor: 'rgba(0,0,0,0.95)' },
});
