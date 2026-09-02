import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, Alert, TextInput, Modal, ActivityIndicator, LayoutAnimation, Platform, UIManager } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../styles/theme';
import { apiRequest } from '../api/client';

if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
    UIManager.setLayoutAnimationEnabledExperimental(true);
}

export default function UsersScreen({ currentUser }) {
    const [users, setUsers] = useState([]);
    const [modalVisible, setModalVisible] = useState(false);
    const [expandedUserId, setExpandedUserId] = useState(null);
    const [userPasswords, setUserPasswords] = useState({});
    const [loadingPassId, setLoadingPassId] = useState(null);

    // Form State
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const [displayName, setDisplayName] = useState('');
    const [email, setEmail] = useState('');
    const [role, setRole] = useState('user');

    const loadUsers = async () => {
        try {
            const data = await apiRequest('/api/admin/users');
            setUsers(data.users || []);
        } catch (err) {
            console.log(err.message);
        }
    };

    useEffect(() => {
        loadUsers();
    }, []);

    // Kart Genişletme & Şifreleri Yükleme
    const toggleAccordion = async (userId) => {
        LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
        if (expandedUserId === userId) {
            setExpandedUserId(null);
            return;
        }

        setExpandedUserId(userId);

        if (!userPasswords[userId]) {
            setLoadingPassId(userId);
            try {
                const res = await apiRequest(`/api/users/${userId}/passwords`);
                setUserPasswords((prev) => ({ ...prev, [userId]: res.passwords || [] }));
            } catch (err) {
                console.log(err.message);
            } finally {
                setLoadingPassId(null);
            }
        }
    };

    const handleAddUser = async () => {
        if (!username || !password || !email) {
            Alert.alert('Eksik Bilgi', 'Kullanıcı adı, şifre ve e-posta zorunludur.');
            return;
        }
        try {
            const res = await apiRequest('/api/admin/users/add', 'POST', {
                username,
                password,
                display_name: displayName,
                email,
                role,
            });
            Alert.alert('Kullanıcı Eklendi', res.message);
            setModalVisible(false);
            setUsername('');
            setPassword('');
            setDisplayName('');
            setEmail('');
            loadUsers();
        } catch (err) {
            Alert.alert('Hata', err.message);
        }
    };

    const handleDeleteUser = (id) => {
        Alert.alert('Kullanıcıyı Sil', 'Bu kullanıcıyı ve şifrelerini silmek istediğinize emin misiniz?', [
            { text: 'Vazgeç', style: 'cancel' },
            {
                text: 'Sil',
                style: 'destructive',
                onPress: async () => {
                    try {
                        await apiRequest('/api/admin/users/delete', 'POST', { id });
                        loadUsers();
                    } catch (err) {
                        Alert.alert('Hata', err.message);
                    }
                },
            },
        ]);
    };

    return (
        <View style={styles.container}>
            <LinearGradient colors={['#0F172A', '#090D16']} style={StyleSheet.absoluteFillObject} />

            <TouchableOpacity onPress={() => setModalVisible(true)} activeOpacity={0.8} style={styles.addBtnContainer}>
                <LinearGradient colors={['#6366F1', '#4F46E5']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.addBtn}>
                    <Ionicons name="person-add" size={18} color="#FFFFFF" />
                    <Text style={styles.addBtnText}>Yeni Kullanıcı Tanımla</Text>
                </LinearGradient>
            </TouchableOpacity>

            <FlatList
                data={users}
                keyExtractor={(item) => item.id.toString()}
                showsVerticalScrollIndicator={false}
                renderItem={({ item }) => {
                    const isExpanded = expandedUserId === item.id;
                    const passwordsList = userPasswords[item.id] || [];

                    return (
                        <View style={styles.userCardWrapper}>
                            <TouchableOpacity activeOpacity={0.8} onPress={() => toggleAccordion(item.id)} style={styles.userCard}>
                                <View style={styles.avatar}>
                                    <Ionicons name="person" size={20} color={colors.primary} />
                                </View>

                                <View style={{ flex: 1, marginLeft: 10 }}>
                                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                                        <Text style={styles.userName}>{item.display_name || item.username}</Text>
                                        <View style={[styles.roleBadge, item.role === 'admin' ? styles.roleAdmin : styles.roleUser]}>
                                            <Text style={[styles.roleBadgeText, item.role === 'admin' ? { color: colors.primary } : { color: colors.cyan }]}>
                                                {item.role.toUpperCase()}
                                            </Text>
                                        </View>
                                    </View>
                                    <Text style={styles.userSub}>@{item.username} • {item.email || 'Mail Yok'}</Text>
                                    <Text style={styles.prefixTag}>Prefiks: {item.prefix}XXX</Text>
                                </View>

                                <View style={styles.cardActions}>
                                    {item.id !== currentUser.id && (
                                        <TouchableOpacity onPress={() => handleDeleteUser(item.id)} style={styles.delBtn}>
                                            <Ionicons name="trash-outline" size={18} color={colors.rose} />
                                        </TouchableOpacity>
                                    )}
                                    <Ionicons
                                        name={isExpanded ? 'chevron-up-circle' : 'chevron-down-circle-outline'}
                                        size={22}
                                        color={isExpanded ? colors.primary : colors.textMuted}
                                    />
                                </View>
                            </TouchableOpacity>

                            {/* Alttan Açılan Şifreler Listesi */}
                            {isExpanded && (
                                <View style={styles.dropdownContainer}>
                                    <View style={styles.dropdownHeader}>
                                        <Ionicons name="key-outline" size={14} color={colors.primary} />
                                        <Text style={styles.dropdownTitle}>{item.display_name} Kullanıcısının Şifreleri</Text>
                                    </View>

                                    {loadingPassId === item.id ? (
                                        <ActivityIndicator size="small" color={colors.primary} style={{ marginVertical: 10 }} />
                                    ) : passwordsList.length > 0 ? (
                                        passwordsList.map((p) => (
                                            <View key={p.id} style={styles.passRow}>
                                                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                                                    <Ionicons name="keypad" size={14} color={colors.textMuted} />
                                                    <Text style={styles.passCode}>{p.code}</Text>
                                                </View>
                                                <View style={[styles.typeBadge, p.type === 'one_time' ? styles.tagOtp : styles.tagPerm]}>
                                                    <Text style={[styles.typeBadgeText, p.type === 'one_time' ? { color: colors.amber } : { color: colors.cyan }]}>
                                                        {p.type === 'one_time' ? 'OTP (Tek Seferlik)' : 'Kalıcı'}
                                                    </Text>
                                                </View>
                                            </View>
                                        ))
                                    ) : (
                                        <Text style={styles.emptyPassText}>Bu kullanıcıya ait aktif şifre bulunmuyor.</Text>
                                    )}
                                </View>
                            )}
                        </View>
                    );
                }}
            />

            {/* Kullanıcı Ekleme Modalı */}
            <Modal visible={modalVisible} transparent animationType="slide">
                <View style={styles.modalOverlay}>
                    <View style={styles.modalCard}>
                        <View style={styles.modalHeader}>
                            <Text style={styles.modalTitle}>Kullanıcı Ekle (Otomatik Prefiks)</Text>
                            <TouchableOpacity onPress={() => setModalVisible(false)}>
                                <Ionicons name="close-circle" size={24} color={colors.textMuted} />
                            </TouchableOpacity>
                        </View>

                        <TextInput style={styles.modalInput} placeholder="Kullanıcı Adı" placeholderTextColor={colors.textDim} value={username} onChangeText={setUsername} autoCapitalize="none" />
                        <TextInput style={styles.modalInput} placeholder="Giriş Şifresi" placeholderTextColor={colors.textDim} secureTextEntry value={password} onChangeText={setPassword} />
                        <TextInput style={styles.modalInput} placeholder="Görünen İsim (Opsiyonel)" placeholderTextColor={colors.textDim} value={displayName} onChangeText={setDisplayName} />
                        <TextInput style={styles.modalInput} placeholder="E-posta Adresi (Doğrulama İçin)" placeholderTextColor={colors.textDim} keyboardType="email-address" autoCapitalize="none" value={email} onChangeText={setEmail} />

                        <View style={styles.roleToggle}>
                            <TouchableOpacity style={[styles.roleToggleBtn, role === 'user' && styles.roleToggleActive]} onPress={() => setRole('user')}>
                                <Text style={[styles.roleToggleText, role === 'user' && { color: '#FFF' }]}>Kullanıcı</Text>
                            </TouchableOpacity>
                            <TouchableOpacity style={[styles.roleToggleBtn, role === 'admin' && styles.roleToggleActive]} onPress={() => setRole('admin')}>
                                <Text style={[styles.roleToggleText, role === 'admin' && { color: '#FFF' }]}>Yönetici</Text>
                            </TouchableOpacity>
                        </View>

                        <TouchableOpacity onPress={handleAddUser} style={styles.btnSave}>
                            <Text style={styles.btnSaveText}>Kullanıcıyı Kaydet</Text>
                        </TouchableOpacity>
                    </View>
                </View>
            </Modal>
        </View>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.bgDark, padding: 16 },
    addBtnContainer: { marginBottom: 14 },
    addBtn: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 6, paddingVertical: 12, borderRadius: 12 },
    addBtnText: { color: '#FFFFFF', fontWeight: '700', fontSize: 13 },
    userCardWrapper: { marginBottom: 10, borderRadius: 12, backgroundColor: colors.cardBg, borderWidth: 1, borderColor: colors.cardBorder, overflow: 'hidden' },
    userCard: { flexDirection: 'row', alignItems: 'center', padding: 12 },
    avatar: { width: 38, height: 38, borderRadius: 10, backgroundColor: 'rgba(99, 102, 241, 0.15)', justifyContent: 'center', alignItems: 'center' },
    userName: { color: colors.text, fontWeight: '700', fontSize: 14 },
    roleBadge: { paddingHorizontal: 6, paddingVertical: 2, borderRadius: 6 },
    roleAdmin: { backgroundColor: 'rgba(99, 102, 241, 0.2)' },
    roleUser: { backgroundColor: 'rgba(6, 182, 212, 0.15)' },
    roleBadgeText: { fontSize: 9, fontWeight: '800' },
    userSub: { color: colors.textMuted, fontSize: 11, marginTop: 2 },
    prefixTag: { color: colors.amber, fontSize: 11, fontWeight: '700', marginTop: 2 },
    cardActions: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    delBtn: { padding: 4 },
    dropdownContainer: { backgroundColor: '#0A0F1D', padding: 12, borderTopWidth: 1, borderTopColor: colors.cardBorder },
    dropdownHeader: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 8 },
    dropdownTitle: { fontSize: 11, fontWeight: '700', color: colors.textMuted, textTransform: 'uppercase' },
    passRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: colors.cardBg, padding: 8, borderRadius: 8, marginBottom: 6, borderWidth: 1, borderColor: colors.cardBorder },
    passCode: { color: colors.text, fontWeight: '700', fontSize: 14, letterSpacing: 1 },
    typeBadge: { paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4 },
    tagPerm: { backgroundColor: 'rgba(6, 182, 212, 0.15)' },
    tagOtp: { backgroundColor: 'rgba(245, 158, 11, 0.15)' },
    typeBadgeText: { fontSize: 10, fontWeight: '700' },
    emptyPassText: { color: colors.textDim, fontSize: 12, fontStyle: 'italic', textAlign: 'center', marginVertical: 6 },
    modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.85)', justifyContent: 'center', padding: 20 },
    modalCard: { backgroundColor: colors.cardBg, borderRadius: 20, padding: 20, borderWidth: 1, borderColor: colors.cardBorder },
    modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 },
    modalTitle: { fontSize: 14, fontWeight: '700', color: colors.text },
    modalInput: { backgroundColor: colors.inputBg, borderWidth: 1, borderColor: colors.cardBorder, borderRadius: 10, padding: 10, color: colors.text, marginBottom: 10, fontSize: 13 },
    roleToggle: { flexDirection: 'row', gap: 8, marginBottom: 14 },
    roleToggleBtn: { flex: 1, paddingVertical: 8, borderRadius: 8, borderWidth: 1, borderColor: colors.cardBorder, alignItems: 'center', backgroundColor: colors.inputBg },
    roleToggleActive: { backgroundColor: colors.primary, borderColor: colors.primary },
    roleToggleText: { color: colors.textMuted, fontSize: 12, fontWeight: '700' },
    btnSave: { height: 42, backgroundColor: colors.primary, borderRadius: 10, justifyContent: 'center', alignItems: 'center' },
    btnSaveText: { color: '#FFFFFF', fontWeight: '700', fontSize: 13 }
});