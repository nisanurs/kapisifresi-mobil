import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, Alert, RefreshControl, TextInput } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../styles/theme';
import { apiRequest } from '../api/client';
import { SvgUri } from 'react-native-svg';

export default function PasswordsScreen({ user }) {
    const [passwords, setPasswords] = useState([]);
    const [passType, setPassType] = useState('permanent'); // permanent | temporary | one_time
    const [durationMinutes, setDurationMinutes] = useState('60');
    const [refreshing, setRefreshing] = useState(false);
    const [unlocking, setUnlocking] = useState(false);
    const [suffixCode, setSuffixCode] = useState('');
    const [cleaning, setCleaning] = useState(false);

    const loadData = async () => {
        if (!user || !user.id) return;
        try {
            const data = await apiRequest(`/api/dashboard-data?user_id=${user.id}&role=${user.role}`);
            setPasswords(data.passwords || []);
        } catch (err) {
            console.log("Veri çekme hatası:", err.message);
        }
    };

    useEffect(() => {
        loadData();
        const interval = setInterval(() => {
            loadData();
        }, 4000);

        return () => clearInterval(interval);
    }, [user]);

    const onRefresh = async () => {
        setRefreshing(true);
        await loadData();
        setRefreshing(false);
    };

    const handleRemoteOpen = async () => {
        setUnlocking(true);
        try {
            await apiRequest('/api/door/open', 'POST', {
                display_name: user ? user.display_name : 'Mobil Kullanıcı'
            });
            Alert.alert('Kapı Açıldı', 'Kilit rölesine tetik sinyali gönderildi.');
        } catch (err) {
            Alert.alert('Hata', err.message);
        } finally {
            setUnlocking(false);
        }
    };

    const handleGenerateRandom = () => {
        const randomThree = Math.floor(100 + Math.random() * 900);
        setSuffixCode(String(randomThree));
    };

    // Şifre Tanımla (Sadeleştirilmiş: Sadece duration gider, role ve duration_minutes yok)
    const handleCreatePassword = async () => {
        if (!user || !user.prefix) {
            return Alert.alert('Hata', 'Kullanıcı prefiksi bulunamadı.');
        }

        if (!suffixCode || suffixCode.length !== 3) {
            return Alert.alert('Hata', 'Lütfen 3 haneli bir kod girin veya "Rastgele" butonuna basın.');
        }

        const mins = parseInt(durationMinutes || '60', 10);
        if (passType === 'temporary' && (!mins || mins <= 0)) {
            return Alert.alert('Hata', 'Lütfen geçerli bir süre (dakika) girin.');
        }

        const code = `${user.prefix}${suffixCode}`;

        try {
            await apiRequest('/api/passwords/add', 'POST', {
                code,
                type: passType,
                duration: passType === 'temporary' ? mins : null,
                user_id: user.id
            });
            Alert.alert('Şifre Aktif Edildi', `Tanımlanan Şifre: ${code}`);
            setSuffixCode('');
            await loadData();
        } catch (err) {
            Alert.alert('Hata', err.message);
        }
    };

    // Tekli Şifre Silme
    const handleDelete = (id) => {
        Alert.alert('Şifreyi Sil', 'Bu şifreyi silmek istediğinize emin misiniz?', [
            { text: 'İptal', style: 'cancel' },
            {
                text: 'Sil',
                style: 'destructive',
                onPress: async () => {
                    try {
                        await apiRequest('/api/passwords/delete', 'POST', { id, user_id: user.id });
                        await loadData();
                    } catch (err) {
                        Alert.alert('Hata', err.message);
                    }
                }
            }
        ]);
    };

    // Süresi Dolanları Toplu Temizleme
    const handleCleanupExpired = async () => {
        setCleaning(true);
        try {
            const res = await apiRequest('/api/passwords/cleanup-expired', 'POST', {
                user_id: user?.id,
                role: user?.role
            });
            Alert.alert('Bilgi', res.message || 'Süresi dolan şifreler temizlendi.');
            await loadData();
        } catch (err) {
            Alert.alert('Hata', err.message || 'Temizleme işlemi yapılamadı.');
        } finally {
            setCleaning(false);
        }
    };

    return (
        <View style={styles.container}>
            <LinearGradient colors={['#0F172A', '#090D16']} style={StyleSheet.absoluteFillObject} />

            {/* Kapı Açma Butonu */}
            <TouchableOpacity activeOpacity={0.85} onPress={handleRemoteOpen} disabled={unlocking} style={styles.heroBtnContainer}>
                <LinearGradient colors={['#10B981', '#059669']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.heroBtn}>
                    <View style={styles.heroIconCircle}>
                        <SvgUri width={26} height={26} uri="https://api.iconify.design/bi/door-open-fill.svg?color=%2310B981" />
                    </View>
                    <View>
                        <Text style={styles.heroTitle}>KAPIYI UZAKTAN AÇ</Text>
                    </View>
                </LinearGradient>
            </TouchableOpacity>

            {/* Şifre Tanımlama Kartı */}
            <View style={styles.card}>
                <View style={styles.cardHeader}>
                    <Ionicons name="key-outline" size={20} color={colors.primary} />
                    <Text style={styles.cardTitle}>Yeni Şifre Tanımla ({user?.prefix || '?'}XXX)</Text>
                </View>

                {/* Giriş & Rastgele Butonu */}
                <View style={styles.inputRow}>
                    <View style={styles.prefixBox}>
                        <Text style={styles.prefixText}>{user?.prefix || '?'}</Text>
                        <Text style={styles.prefixSub}>Prefiks</Text>
                    </View>

                    <TextInput
                        style={styles.codeTextInput}
                        value={suffixCode}
                        onChangeText={(t) => setSuffixCode(t.replace(/[^0-9]/g, ''))}
                        maxLength={3}
                        keyboardType="numeric"
                        placeholder="3 Hane Yazın"
                        placeholderTextColor={colors.textDim}
                    />

                    <TouchableOpacity onPress={handleGenerateRandom} style={styles.rndBtn}>
                        <SvgUri width={16} height={16} uri="https://api.iconify.design/fad/random-1dice.svg?color=%23FFFFFF" />
                        <Text style={styles.rndBtnText}>Rastgele</Text>
                    </TouchableOpacity>
                </View>

                {/* Şifre Tipi Seçimi */}
                <View style={styles.typeSelector}>
                    <TouchableOpacity
                        style={[styles.typePill, passType === 'permanent' && styles.typePillActive]}
                        onPress={() => setPassType('permanent')}
                    >
                        <Ionicons name="shield-checkmark" size={13} color={passType === 'permanent' ? '#FFF' : colors.textMuted} />
                        <Text style={[styles.typePillText, passType === 'permanent' && styles.typePillTextActive]}>Süresiz</Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                        style={[styles.typePill, passType === 'temporary' && styles.typePillActive]}
                        onPress={() => setPassType('temporary')}
                    >
                        <Ionicons name="time-outline" size={13} color={passType === 'temporary' ? '#FFF' : colors.textMuted} />
                        <Text style={[styles.typePillText, passType === 'temporary' && styles.typePillTextActive]}>Süreli</Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                        style={[styles.typePill, passType === 'one_time' && styles.typePillActive]}
                        onPress={() => setPassType('one_time')}
                    >
                        <Ionicons name="flash-outline" size={13} color={passType === 'one_time' ? '#FFF' : colors.textMuted} />
                        <Text style={[styles.typePillText, passType === 'one_time' && styles.typePillTextActive]}>OTP</Text>
                    </TouchableOpacity>
                </View>

                {/* Süreli İçin Dakika Kutusu */}
                {passType === 'temporary' && (
                    <View style={styles.durationRow}>
                        <Ionicons name="hourglass-outline" size={16} color={colors.primary} />
                        <Text style={styles.durationLabel}>Geçerlilik Süresi:</Text>
                        <TextInput
                            style={styles.durationInput}
                            value={durationMinutes}
                            onChangeText={(t) => setDurationMinutes(t.replace(/[^0-9]/g, ''))}
                            keyboardType="numeric"
                            maxLength={4}
                            placeholder="Dk"
                            placeholderTextColor={colors.textDim}
                        />
                        <Text style={styles.durationUnit}>Dakika</Text>
                    </View>
                )}

                {/* Şifreyi Kaydet Butonu */}
                <TouchableOpacity onPress={handleCreatePassword} activeOpacity={0.8} style={styles.generateBtn}>
                    <LinearGradient colors={['#6366F1', '#4F46E5']} style={styles.gradientBtn}>
                        <Ionicons name="checkmark-circle-outline" size={16} color="#FFFFFF" />
                        <Text style={styles.generateBtnText}>Şifreyi Kaydet</Text>
                    </LinearGradient>
                </TouchableOpacity>
            </View>

            {/* Başlık ve Süresi Dolanları Sil Butonu */}
            <View style={styles.listHeaderRow}>
                <Text style={styles.listHeaderTitle}>Aktif Şifrelerim ({passwords.length})</Text>

                <TouchableOpacity onPress={handleCleanupExpired} disabled={cleaning} style={styles.cleanupBtn}>
                    <Ionicons name="trash-bin-outline" size={13} color="#F43F5E" />
                    <Text style={styles.cleanupBtnText}>
                        {cleaning ? 'Temizleniyor...' : 'Süresi Dolanları Sil'}
                    </Text>
                </TouchableOpacity>
            </View>

            {/* Şifre Listesi */}
            <FlatList
                data={passwords}
                keyExtractor={(item) => item.id ? item.id.toString() : Math.random().toString()}
                refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />}
                showsVerticalScrollIndicator={false}
                renderItem={({ item }) => {
                    let badgeStyle = styles.tagPerm;
                    let textStyle = { color: colors.cyan };
                    let label = 'Kalıcı';

                    if (item.type === 'one_time') {
                        badgeStyle = styles.tagOtp;
                        textStyle = { color: colors.amber };
                        label = 'OTP';
                    } else if (item.type === 'temporary') {
                        const nowSec = Math.floor(Date.now() / 1000);
                        let validUntil = Number(item.valid_until);

                        if (validUntil > 1000000000000) {
                            validUntil = Math.floor(validUntil / 1000);
                        }

                        const diffSec = validUntil - nowSec;

                        if (!validUntil || diffSec <= 0) {
                            badgeStyle = styles.tagExpired;
                            textStyle = { color: '#F43F5E' };
                            label = 'SÜRESİ DOLDU';
                        } else {
                            const remainingMin = Math.ceil(diffSec / 60);
                            badgeStyle = styles.tagTemp;
                            textStyle = { color: '#C084FC' };
                            label = `Süreli (${remainingMin} dk kaldı)`;
                        }
                    }

                    return (
                        <View style={styles.passRow}>
                            <View style={styles.passRowLeft}>
                                <View style={styles.keyIconWrapper}>
                                    <Ionicons name="key" size={16} color={colors.primary} />
                                </View>
                                <View>
                                    <Text style={styles.passCodeText}>{item.code}</Text>
                                    <Text style={styles.passRoleText}>Kayıt No: #{item.id}</Text>
                                </View>
                            </View>

                            <View style={styles.passRowRight}>
                                <View style={[styles.tagBadge, badgeStyle]}>
                                    <Text style={[styles.tagText, textStyle]}>{label}</Text>
                                </View>
                                <TouchableOpacity onPress={() => handleDelete(item.id)} style={styles.delBtn}>
                                    <Ionicons name="trash-outline" size={18} color={colors.rose} />
                                </TouchableOpacity>
                            </View>
                        </View>
                    );
                }}
                ListEmptyComponent={<Text style={styles.emptyText}>Henüz aktif bir şifreniz bulunmuyor.</Text>}
            />
        </View>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.bgDark, padding: 16 },
    heroBtnContainer: { marginBottom: 16 },
    heroBtn: { flexDirection: 'row', alignItems: 'center', padding: 14, borderRadius: 16, gap: 12 },
    heroIconCircle: { width: 42, height: 42, borderRadius: 12, backgroundColor: '#FFFFFF', justifyContent: 'center', alignItems: 'center' },
    heroTitle: { color: '#FFFFFF', fontWeight: '800', fontSize: 15 },
    card: { backgroundColor: colors.cardBg, borderRadius: 16, padding: 16, borderWidth: 1, borderColor: colors.cardBorder, marginBottom: 16 },
    cardHeader: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 12 },
    cardTitle: { fontSize: 13, fontWeight: '700', color: colors.text },
    inputRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 12 },
    prefixBox: { backgroundColor: colors.inputBg, borderWidth: 1, borderColor: colors.primary, borderRadius: 10, width: 48, height: 44, justifyContent: 'center', alignItems: 'center' },
    prefixText: { color: colors.primary, fontSize: 16, fontWeight: '800' },
    prefixSub: { color: colors.textMuted, fontSize: 8, textTransform: 'uppercase' },
    codeTextInput: { flex: 1, height: 44, backgroundColor: colors.inputBg, borderWidth: 1, borderColor: colors.cardBorder, borderRadius: 10, paddingHorizontal: 12, color: colors.text, fontSize: 15, fontWeight: '700', letterSpacing: 2 },
    rndBtn: { height: 44, paddingHorizontal: 12, backgroundColor: '#0284c7', borderRadius: 10, flexDirection: 'row', alignItems: 'center', gap: 6 },
    rndBtnText: { color: '#FFFFFF', fontSize: 12, fontWeight: '700' },
    typeSelector: { flexDirection: 'row', gap: 6, marginBottom: 12 },
    typePill: { flex: 1, flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 4, paddingVertical: 8, borderRadius: 10, backgroundColor: colors.inputBg, borderWidth: 1, borderColor: colors.cardBorder },
    typePillActive: { backgroundColor: 'rgba(99, 102, 241, 0.2)', borderColor: colors.primary },
    typePillText: { fontSize: 11, fontWeight: '600', color: colors.textMuted },
    typePillTextActive: { color: '#FFFFFF' },
    durationRow: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.inputBg, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 10, borderWidth: 1, borderColor: colors.cardBorder, marginBottom: 12, gap: 8 },
    durationLabel: { color: colors.textMuted, fontSize: 12, fontWeight: '600' },
    durationInput: { backgroundColor: colors.cardBg, borderWidth: 1, borderColor: colors.primary, borderRadius: 6, width: 60, height: 32, textAlign: 'center', color: colors.text, fontWeight: '700', fontSize: 13 },
    durationUnit: { color: colors.textMuted, fontSize: 12 },
    generateBtn: { borderRadius: 10, overflow: 'hidden' },
    gradientBtn: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 6, paddingVertical: 10 },
    generateBtnText: { color: '#FFFFFF', fontWeight: '700', fontSize: 13 },
    listHeaderRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
    listHeaderTitle: { fontSize: 13, fontWeight: '700', color: colors.textMuted, textTransform: 'uppercase' },
    cleanupBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: 'rgba(244, 63, 94, 0.1)', borderWidth: 1, borderColor: 'rgba(244, 63, 94, 0.3)', paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8 },
    cleanupBtnText: { color: '#F43F5E', fontSize: 11, fontWeight: '700' },
    passRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: colors.cardBg, padding: 12, borderRadius: 12, marginBottom: 8, borderWidth: 1, borderColor: colors.cardBorder },
    passRowLeft: { flexDirection: 'row', alignItems: 'center', gap: 10 },
    keyIconWrapper: { width: 34, height: 34, borderRadius: 8, backgroundColor: 'rgba(99, 102, 241, 0.15)', justifyContent: 'center', alignItems: 'center' },
    passCodeText: { color: colors.text, fontWeight: '700', fontSize: 16 },
    passRoleText: { color: colors.textDim, fontSize: 11, marginTop: 2 },
    passRowRight: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    tagBadge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6 },
    tagPerm: { backgroundColor: 'rgba(6, 182, 212, 0.15)' },
    tagTemp: { backgroundColor: 'rgba(168, 85, 247, 0.15)' },
    tagOtp: { backgroundColor: 'rgba(245, 158, 11, 0.15)' },
    tagExpired: { backgroundColor: 'rgba(244, 63, 94, 0.15)' },
    tagText: { fontSize: 11, fontWeight: '700' },
    delBtn: { padding: 4 },
    emptyText: { color: colors.textDim, fontSize: 13, textAlign: 'center', marginTop: 20 }
});