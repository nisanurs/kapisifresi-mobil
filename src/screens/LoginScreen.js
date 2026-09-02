import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Modal, Alert, ActivityIndicator, KeyboardAvoidingView, Platform, ScrollView } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../styles/theme';
import { apiRequest } from '../api/client';
import { SvgUri } from 'react-native-svg';

export default function LoginScreen({ onLoginSuccess }) {
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const [showPass, setShowPass] = useState(false);
    const [loading, setLoading] = useState(false);

    const [modalVisible, setModalVisible] = useState(false);
    const [forgotStep, setForgotStep] = useState(1);
    const [forgotUser, setForgotUser] = useState('');
    const [resetCode, setResetCode] = useState('');
    const [newPass, setNewPass] = useState('');
    const [showNewPass, setShowNewPass] = useState(false);

    const handleLogin = async () => {
        if (!username || !password) return Alert.alert('Eksik Bilgi', 'Kullanıcı adı ve şifre giriniz.');
        setLoading(true);
        try {
            const data = await apiRequest('/api/auth/login', 'POST', { username, password });
            onLoginSuccess(data.user);
        } catch (err) {
            Alert.alert('Giriş Yapılamadı', err.message);
        } finally {
            setLoading(false);
        }
    };

    const handleRequestCode = async () => {
        if (!forgotUser) return Alert.alert('Uyarı', 'Kullanıcı adınızı girin.');
        try {
            const res = await apiRequest('/api/auth/forgot-password', 'POST', { username: forgotUser });
            Alert.alert('Kod Gönderildi', res.message);
            setForgotStep(2);
        } catch (err) {
            Alert.alert('Hata', err.message);
        }
    };

    const handleResetPassword = async () => {
        if (!resetCode || !newPass) return Alert.alert('Eksik Alan', 'Doğrulama kodu ve yeni şifreyi girin.');
        try {
            const res = await apiRequest('/api/auth/reset-password', 'POST', {
                username: forgotUser,
                reset_code: resetCode,
                new_password: newPass,
            });
            Alert.alert('Başarılı', res.message);
            setModalVisible(false);
            setForgotStep(1);
            setResetCode('');
            setNewPass('');
            setForgotUser('');
        } catch (err) {
            Alert.alert('Hata', err.message);
        }
    };

    return (
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.container}>
            <LinearGradient colors={['#0F172A', '#090D16', '#05070D']} style={StyleSheet.absoluteFillObject} />
            <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>

                <View style={styles.header}>
                    <LinearGradient colors={['#6366F1', '#A855F7']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.logoBadge}>
                        <Ionicons name="shield-checkmark" size={36} color="#FFFFFF" />
                    </LinearGradient>
                    <Text style={styles.appTitle}>Şifre Paneli</Text>
                    <Text style={styles.appSubtitle}>Kapı Şifresi Yönetim Paneli</Text>
                </View>

                <View style={styles.card}>
                    <Text style={styles.inputLabel}>Kullanıcı Adı</Text>
                    <View style={styles.inputWrapper}>
                        <Ionicons name="person-outline" size={18} color={colors.textMuted} style={styles.inputIcon} />
                        <TextInput
                            style={styles.input}
                            placeholder="Ad"
                            placeholderTextColor={colors.textDim}
                            value={username}
                            onChangeText={setUsername}
                            autoCapitalize="none"
                        />
                    </View>

                    <Text style={styles.inputLabel}>Giriş Şifresi</Text>
                    <View style={styles.inputWrapper}>
                        <Ionicons name="lock-closed-outline" size={18} color={colors.textMuted} style={styles.inputIcon} />
                        <TextInput
                            style={styles.input}
                            placeholder="••••••••"
                            placeholderTextColor={colors.textDim}
                            secureTextEntry={!showPass}
                            value={password}
                            onChangeText={setPassword}
                        />
                        <TouchableOpacity onPress={() => setShowPass(!showPass)} style={styles.eyeBtn}>
                            <Ionicons name={showPass ? 'eye-off-outline' : 'eye-outline'} size={18} color={colors.textMuted} />
                        </TouchableOpacity>
                    </View>

                    <TouchableOpacity onPress={handleLogin} disabled={loading} activeOpacity={0.8}>
                        <LinearGradient colors={['#6366F1', '#4F46E5']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.btnSubmit}>
                            {loading ? (
                                <ActivityIndicator color="#FFFFFF" />
                            ) : (
                                <>
                                    <Text style={styles.btnSubmitText}>Giriş Yap</Text>
                                    <Ionicons name="arrow-forward" size={18} color="#FFFFFF" />
                                </>
                            )}
                        </LinearGradient>
                    </TouchableOpacity>

                    <TouchableOpacity onPress={() => setModalVisible(true)} style={styles.forgotBtn}>
                        <Text style={styles.forgotBtnText}>Şifrenizi mi unuttunuz?</Text>
                    </TouchableOpacity>
                </View>
            </ScrollView>

            {/* Şifremi Unuttum Modal */}
            <Modal visible={modalVisible} transparent animationType="fade">
                <View style={styles.modalOverlay}>
                    <View style={styles.modalCard}>
                        <View style={styles.modalHeader}>
                            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                                <SvgUri
                                    width={24}
                                    height={24}
                                    uri="https://api.iconify.design/fluent-color/person-key-20.svg"
                                />
                                <Text style={styles.modalTitle}>Şifre Sıfırlama</Text>
                            </View>
                            <TouchableOpacity onPress={() => { setModalVisible(false); setForgotStep(1); }}>
                                <Ionicons name="close-circle" size={24} color={colors.textMuted} />
                            </TouchableOpacity>
                        </View>

                        {forgotStep === 1 ? (
                            <>
                                <Text style={styles.inputLabel}>Kullanıcı Adınız</Text>
                                <View style={styles.inputWrapper}>
                                    <Ionicons name="person-outline" size={18} color={colors.textMuted} style={styles.inputIcon} />
                                    <TextInput
                                        style={styles.input}
                                        placeholder="kullanıcı adınız"
                                        placeholderTextColor={colors.textDim}
                                        value={forgotUser}
                                        onChangeText={setForgotUser}
                                        autoCapitalize="none"
                                    />
                                </View>
                                <TouchableOpacity onPress={handleRequestCode} style={styles.btnPrimarySmall}>
                                    <Text style={styles.btnSubmitText}>E-postaya Kod Gönder</Text>
                                </TouchableOpacity>
                            </>
                        ) : (
                            <>
                                <Text style={styles.inputLabel}>6 Haneli Kod</Text>
                                <View style={styles.inputWrapper}>
                                    <Ionicons name="key-outline" size={18} color={colors.textMuted} style={styles.inputIcon} />
                                    <TextInput
                                        style={[styles.input, { letterSpacing: 4, fontWeight: 'bold' }]}
                                        placeholder="000000"
                                        placeholderTextColor={colors.textDim}
                                        keyboardType="numeric"
                                        maxLength={6}
                                        value={resetCode}
                                        onChangeText={setResetCode}
                                    />
                                </View>

                                <Text style={styles.inputLabel}>Yeni Şifreniz</Text>
                                <View style={styles.inputWrapper}>
                                    <Ionicons name="lock-closed-outline" size={18} color={colors.textMuted} style={styles.inputIcon} />
                                    <TextInput
                                        style={styles.input}
                                        placeholder="En az 4 karakter"
                                        placeholderTextColor={colors.textDim}
                                        secureTextEntry={!showNewPass}
                                        value={newPass}
                                        onChangeText={setNewPass}
                                    />
                                    <TouchableOpacity onPress={() => setShowNewPass(!showNewPass)} style={styles.eyeBtn}>
                                        <Ionicons name={showNewPass ? 'eye-off-outline' : 'eye-outline'} size={18} color={colors.textMuted} />
                                    </TouchableOpacity>
                                </View>

                                <TouchableOpacity onPress={handleResetPassword} style={[styles.btnPrimarySmall, { backgroundColor: colors.emerald }]}>
                                    <Text style={styles.btnSubmitText}>Şifreyi Güncelle</Text>
                                </TouchableOpacity>
                            </>
                        )}
                    </View>
                </View>
            </Modal>
        </KeyboardAvoidingView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.bgDark },
    scrollContent: { flexGrow: 1, justifyContent: 'center', padding: 24 },
    header: { alignItems: 'center', marginBottom: 28 },
    logoBadge: { width: 68, height: 68, borderRadius: 20, justifyContent: 'center', alignItems: 'center', marginBottom: 14 },
    appTitle: { fontSize: 24, fontWeight: '800', color: colors.text },
    appSubtitle: { fontSize: 13, color: colors.textMuted, marginTop: 4 },
    card: { backgroundColor: colors.cardBg, borderRadius: 20, padding: 22, borderWidth: 1, borderColor: colors.cardBorder },
    inputLabel: { fontSize: 11, fontWeight: '700', color: colors.textMuted, textTransform: 'uppercase', marginBottom: 6 },
    inputWrapper: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.inputBg, borderWidth: 1, borderColor: colors.cardBorder, borderRadius: 12, paddingHorizontal: 12, marginBottom: 16, height: 48 },
    inputIcon: { marginRight: 8 },
    input: { flex: 1, color: colors.text, fontSize: 14 },
    eyeBtn: { padding: 4 },
    btnSubmit: { height: 48, borderRadius: 12, flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 8, marginTop: 6 },
    btnSubmitText: { color: '#FFFFFF', fontSize: 14, fontWeight: '700' },
    forgotBtn: { alignItems: 'center', marginTop: 16 },
    forgotBtnText: { color: colors.textMuted, fontSize: 13 },
    modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.85)', justifyContent: 'center', padding: 20 },
    modalCard: { backgroundColor: colors.cardBg, borderRadius: 20, padding: 22, borderWidth: 1, borderColor: colors.cardBorder },
    modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
    modalTitle: { fontSize: 16, fontWeight: '700', color: colors.text },
    btnPrimarySmall: { height: 44, backgroundColor: colors.primary, borderRadius: 10, justifyContent: 'center', alignItems: 'center', marginTop: 8 }
});