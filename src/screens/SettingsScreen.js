import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity, Alert, ScrollView, ActivityIndicator } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../styles/theme';
import { apiRequest } from '../api/client';

export default function SettingsScreen({ user, onLogout }) {
    const [displayName, setDisplayName] = useState(user?.display_name || '');
    const [isEditingName, setIsEditingName] = useState(false);
    const [nameLoading, setNameLoading] = useState(false);

    const [curPass, setCurPass] = useState('');
    const [newPass, setNewPass] = useState('');
    const [confPass, setConfPass] = useState('');
    const [passLoading, setPassLoading] = useState(false);

    useEffect(() => {
        if (user?.display_name) {
            setDisplayName(user.display_name);
        }
    }, [user]);

    // Görünen İsim Güncelleme
    const handleUpdateName = async () => {
        if (!displayName.trim()) {
            return Alert.alert('Hata', 'Görünen isim boş bırakılamaz.');
        }

        setNameLoading(true);
        try {
            const res = await apiRequest('/api/user/update-profile', 'POST', {
                user_id: user?.id,
                display_name: displayName.trim()
            });

            Alert.alert('Başarılı', res.message || 'Görünen isminiz güncellendi.');
            setIsEditingName(false);

            // Ekrandaki ve bellekteki ismi anında güncelle
            if (user) {
                user.display_name = displayName.trim();
            }
        } catch (err) {
            Alert.alert('Hata', err.message || 'İsim güncellenemedi.');
        } finally {
            setNameLoading(false);
        }
    };

    // Şifre Güncelleme
    const handleChangePass = async () => {
        if (!curPass || !newPass || !confPass) {
            return Alert.alert('Hata', 'Tüm alanları doldurunuz.');
        }
        if (newPass !== confPass) {
            return Alert.alert('Hata', 'Yeni şifreler birbiriyle eşleşmiyor.');
        }

        setPassLoading(true);
        try {
            const res = await apiRequest('/api/user/change-password', 'POST', {
                user_id: user?.id,
                username: user?.username,
                current_password: curPass.trim(),
                new_password: newPass.trim(),
                confirm_password: confPass.trim(),
            });
            Alert.alert('Başarılı', res.message || 'Giriş şifreniz güncellendi.');
            setCurPass('');
            setNewPass('');
            setConfPass('');
        } catch (err) {
            Alert.alert('Hata', err.message || 'Şifre güncellenemedi.');
        } finally {
            setPassLoading(false);
        }
    };

    return (
        <ScrollView style={styles.container} contentContainerStyle={{ padding: 16 }} showsVerticalScrollIndicator={false}>
            <LinearGradient colors={['#0F172A', '#090D16']} style={StyleSheet.absoluteFillObject} />

            {/* Profil Kartı */}
            <View style={styles.profileCard}>
                <View style={styles.avatarLarge}>
                    <Ionicons name="person-circle" size={56} color={colors.primary} />
                </View>

                {/* Düzenlenebilir İsim Alanı */}
                {isEditingName ? (
                    <View style={styles.editNameRow}>
                        <TextInput
                            style={styles.nameInput}
                            value={displayName}
                            onChangeText={setDisplayName}
                            placeholder="Yeni görünen isim"
                            placeholderTextColor={colors.textDim}
                            autoFocus
                        />
                        <TouchableOpacity onPress={handleUpdateName} disabled={nameLoading} style={styles.btnSmallSave}>
                            {nameLoading ? (
                                <ActivityIndicator size="small" color="#FFFFFF" />
                            ) : (
                                <Ionicons name="checkmark" size={18} color="#FFFFFF" />
                            )}
                        </TouchableOpacity>
                        <TouchableOpacity onPress={() => { setIsEditingName(false); setDisplayName(user?.display_name || ''); }} style={styles.btnSmallCancel}>
                            <Ionicons name="close" size={18} color={colors.rose} />
                        </TouchableOpacity>
                    </View>
                ) : (
                    <TouchableOpacity activeOpacity={0.7} onPress={() => setIsEditingName(true)} style={styles.nameRow}>
                        <Text style={styles.profileName}>{displayName || user?.username || 'Kullanıcı'}</Text>
                        <Ionicons name="pencil-outline" size={16} color={colors.primary} style={{ marginLeft: 6 }} />
                    </TouchableOpacity>
                )}

                <Text style={styles.profileRole}>
                    {(user?.role || 'USER').toUpperCase()} • Prefiks: {user?.prefix || '?'}XXX
                </Text>

                <View style={styles.emailPill}>
                    <Ionicons name="mail-outline" size={13} color={colors.textMuted} />
                    <Text style={styles.emailText}>{user?.email || 'Mail Tanımsız'}</Text>
                </View>
            </View>

            {/* Şifre Güncelleme Kartı */}
            <View style={styles.card}>
                <View style={styles.cardHeader}>
                    <Ionicons name="lock-closed-outline" size={18} color={colors.primary} />
                    <Text style={styles.cardTitle}>Web & Mobil Giriş Şifresi</Text>
                </View>

                <TextInput
                    style={styles.input}
                    placeholder="Mevcut Şifre"
                    placeholderTextColor={colors.textDim}
                    secureTextEntry
                    value={curPass}
                    onChangeText={setCurPass}
                />
                <TextInput
                    style={styles.input}
                    placeholder="Yeni Şifre"
                    placeholderTextColor={colors.textDim}
                    secureTextEntry
                    value={newPass}
                    onChangeText={setNewPass}
                />
                <TextInput
                    style={styles.input}
                    placeholder="Yeni Şifre (Tekrar)"
                    placeholderTextColor={colors.textDim}
                    secureTextEntry
                    value={confPass}
                    onChangeText={setConfPass}
                />

                <TouchableOpacity onPress={handleChangePass} disabled={passLoading} style={styles.btnSave}>
                    {passLoading ? (
                        <ActivityIndicator color="#FFFFFF" />
                    ) : (
                        <Text style={styles.btnSaveText}>Şifreyi Güncelle</Text>
                    )}
                </TouchableOpacity>
            </View>

            {/* Çıkış Yap Butonu */}
            <TouchableOpacity onPress={onLogout} style={styles.logoutBtn}>
                <Ionicons name="log-out-outline" size={18} color={colors.rose} />
                <Text style={styles.logoutBtnText}>Oturumu Kapat</Text>
            </TouchableOpacity>
        </ScrollView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.bgDark },
    profileCard: { backgroundColor: colors.cardBg, borderRadius: 20, padding: 18, alignItems: 'center', borderWidth: 1, borderColor: colors.cardBorder, marginBottom: 16 },
    avatarLarge: { marginBottom: 8 },
    nameRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 2 },
    profileName: { fontSize: 17, fontWeight: '800', color: colors.text },
    editNameRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginVertical: 4 },
    nameInput: { backgroundColor: colors.inputBg, borderWidth: 1, borderColor: colors.primary, borderRadius: 8, paddingHorizontal: 10, paddingVertical: 4, color: colors.text, fontSize: 14, minWidth: 140, textAlign: 'center' },
    btnSmallSave: { backgroundColor: colors.primary, padding: 6, borderRadius: 8 },
    btnSmallCancel: { backgroundColor: 'rgba(244, 63, 94, 0.1)', padding: 6, borderRadius: 8, borderWidth: 1, borderColor: colors.rose },
    profileRole: { fontSize: 12, color: colors.primary, fontWeight: '700', marginTop: 4 },
    emailPill: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: colors.inputBg, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8, marginTop: 10, borderWidth: 1, borderColor: colors.cardBorder },
    emailText: { color: colors.textMuted, fontSize: 12 },
    card: { backgroundColor: colors.cardBg, borderRadius: 16, padding: 16, borderWidth: 1, borderColor: colors.cardBorder, marginBottom: 16 },
    cardHeader: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 12 },
    cardTitle: { fontSize: 13, fontWeight: '700', color: colors.text },
    input: { backgroundColor: colors.inputBg, borderWidth: 1, borderColor: colors.cardBorder, borderRadius: 10, padding: 10, color: colors.text, marginBottom: 8, fontSize: 13 },
    btnSave: { height: 42, backgroundColor: colors.primary, borderRadius: 10, justifyContent: 'center', alignItems: 'center', marginTop: 4 },
    btnSaveText: { color: '#FFFFFF', fontWeight: '700', fontSize: 13 },
    logoutBtn: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 6, backgroundColor: 'rgba(244, 63, 94, 0.1)', borderWidth: 1, borderColor: colors.rose, paddingVertical: 12, borderRadius: 12, marginBottom: 20 },
    logoutBtnText: { color: colors.rose, fontWeight: '700', fontSize: 13 }
});