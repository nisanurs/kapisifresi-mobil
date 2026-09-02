import React, { useState, useCallback } from 'react';
import { View, Text, StyleSheet, FlatList, RefreshControl } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../styles/theme';
import { apiRequest } from '../api/client';

export default function LogsScreen({ user }) {
    const [logs, setLogs] = useState([]);
    const [refreshing, setRefreshing] = useState(false);

    const loadLogs = async () => {
        if (!user || !user.id) return;
        try {
            const data = await apiRequest(`/api/dashboard-data?user_id=${user.id}&role=${user.role}`);
            setLogs(data.logs || []);
        } catch (err) {
            console.log("Log çekme hatası:", err.message);
        }
    };

    useFocusEffect(
        useCallback(() => {
            loadLogs();
        }, [user])
    );

    const onRefresh = async () => {
        setRefreshing(true);
        await loadLogs();
        setRefreshing(false);
    };

    return (
        <View style={styles.container}>
            <LinearGradient colors={['#0F172A', '#090D16']} style={StyleSheet.absoluteFillObject} />

            <View style={styles.headerRow}>
                <Text style={styles.headerTitle}>
                    {user?.role === 'admin' ? 'Tüm Kapı Geçiş Kayıtları' : 'Kişisel Geçiş Kayıtlarım'}
                </Text>
                <View style={[styles.badge, user?.role === 'admin' ? styles.badgeAdmin : styles.badgeUser]}>
                    <Text style={styles.badgeText}>{user?.role === 'admin' ? 'YÖNETİCİ' : `PREFİKS: ${user?.prefix}`}</Text>
                </View>
            </View>

            <FlatList
                data={logs}
                keyExtractor={(item) => item.id ? item.id.toString() : Math.random().toString()}
                refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />}
                showsVerticalScrollIndicator={false}
                renderItem={({ item }) => {
                    const isGranted = item.access_granted === 1 || item.access_granted === true;
                    return (
                        <View style={styles.logCard}>
                            <View style={styles.logLeft}>
                                <View style={[styles.iconBox, isGranted ? styles.iconSuccess : styles.iconFail]}>
                                    <Ionicons
                                        name={isGranted ? "checkmark-circle" : "close-circle"}
                                        size={20}
                                        color={isGranted ? colors.emerald || '#10B981' : colors.rose || '#F43F5E'}
                                    />
                                </View>
                                <View>
                                    <Text style={styles.ownerText}>{item.owner_name || 'Bilinmeyen Kullanıcı'}</Text>
                                    <Text style={styles.codeSubText}>Kod: {item.entered_code || '---'}</Text>
                                </View>
                            </View>

                            <View style={styles.logRight}>
                                <Text style={[styles.statusText, { color: isGranted ? '#10B981' : '#F43F5E' }]}>
                                    {isGranted ? 'Başarılı' : 'Reddedildi'}
                                </Text>
                                <Text style={styles.timeText}>
                                    {item.timestamp ? item.timestamp.split(' ')[1] || item.timestamp : ''}
                                </Text>
                            </View>
                        </View>
                    );
                }}
                ListEmptyComponent={
                    <Text style={styles.emptyText}>Henüz size ait bir geçiş kaydı bulunmuyor.</Text>
                }
            />
        </View>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.bgDark, padding: 16 },
    headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
    headerTitle: { fontSize: 13, fontWeight: '700', color: colors.textMuted, textTransform: 'uppercase' },
    badge: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6 },
    badgeAdmin: { backgroundColor: 'rgba(99, 102, 241, 0.2)' },
    badgeUser: { backgroundColor: 'rgba(6, 182, 212, 0.2)' },
    badgeText: { fontSize: 10, fontWeight: '800', color: colors.text },
    logCard: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: colors.cardBg, padding: 12, borderRadius: 12, marginBottom: 8, borderWidth: 1, borderColor: colors.cardBorder },
    logLeft: { flexDirection: 'row', alignItems: 'center', gap: 10 },
    iconBox: { width: 36, height: 36, borderRadius: 10, justifyContent: 'center', alignItems: 'center' },
    iconSuccess: { backgroundColor: 'rgba(16, 185, 129, 0.15)' },
    iconFail: { backgroundColor: 'rgba(244, 63, 94, 0.15)' },
    ownerText: { color: colors.text, fontWeight: '700', fontSize: 14 },
    codeSubText: { color: colors.textDim, fontSize: 11, marginTop: 2 },
    logRight: { alignItems: 'flex-end' },
    statusText: { fontSize: 12, fontWeight: '700' },
    timeText: { color: colors.textMuted, fontSize: 10, marginTop: 2 },
    emptyText: { color: colors.textDim, fontSize: 13, textAlign: 'center', marginTop: 30 }
});