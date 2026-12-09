import React, { useState, useRef, useEffect } from 'react';
import {
  View, Text, StyleSheet, SafeAreaView, ScrollView,
  TouchableOpacity, TextInput, ActivityIndicator, KeyboardAvoidingView, Platform
} from 'react-native';
import { Ionicons } from '../components/Icon';
import { api } from '../services/api';

import { themed } from '../constants/theme';
import { t } from '../i18n';
import { getLangue } from '../settings';
const SUGGESTIONS = [
  "Combien j'ai dépensé ce mois ?",
  "Quelle est ma principale dépense ?",
  "Puis-je me permettre 500 DT ?",
  "Comment améliorer mon budget ?",
];

export default function ChatScreen({ navigation }) {
  const [messages, setMessages]   = useState([
    {
      role: 'assistant',
      content: t("Bonjour ! Je suis Attijari AI, votre assistant financier personnel. Comment puis-je vous aider aujourd'hui ? 😊"),
    }
  ]);
  const [input, setInput]         = useState('');
  const [loading, setLoading]     = useState(false);
  const scrollRef                 = useRef(null);

  useEffect(() => {
    scrollRef.current?.scrollToEnd({ animated: true });
  }, [messages]);

  const sendMessage = async (text) => {
    const msg = text || input.trim();
    if (!msg) return;

    const userMsg = { role: 'user', content: msg };
    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setLoading(true);

    try {
      const history = messages.map(m => ({ role: m.role, content: m.content }));
      // En anglais, on demande à l'assistant de répondre en anglais.
      const envoye  = getLangue() === 'en' ? `${msg}\n\n(Please answer in English.)` : msg;
      const result  = await api.chat(envoye, history);
      setMessages(prev => [...prev, {
        role:    'assistant',
        content: result.response,
      }]);
    } catch (err) {
      setMessages(prev => [...prev, {
        role:    'assistant',
        content: t("Désolé, une erreur s'est produite. Réessayez."),
      }]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>

      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.canGoBack() ? navigation.goBack() : navigation.navigate('Main')} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={22} color="#0A0A0A" />
        </TouchableOpacity>
        <View style={styles.headerCenter}>
          <View style={styles.avatarDot}>
            <Ionicons name="sparkles" size={18} color="#fff" />
          </View>
          <View>
            <Text style={styles.headerTitle}>{t("Attijari AI")}</Text>
            <Text style={styles.headerSub}>{t("Assistant financier")}</Text>
          </View>
        </View>
        <View style={{ width: 38 }} />
      </View>

      {/* Messages */}
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={90}
      >
        <ScrollView
          ref={scrollRef}
          style={styles.messages}
          contentContainerStyle={styles.messagesContent}
          showsVerticalScrollIndicator={false}
        >
          {/* Suggestions */}
          {messages.length === 1 && (
            <View style={styles.suggestions}>
              <Text style={styles.suggestionsTitle}>{t("Questions fréquentes")}</Text>
              {SUGGESTIONS.map((s, i) => (
                <TouchableOpacity
                  key={i}
                  style={styles.suggestionBtn}
                  onPress={() => sendMessage(t(s))}
                >
                  <Text style={styles.suggestionText}>{t(s)}</Text>
                  <Ionicons name="arrow-forward" size={14} color="#FF6B00" />
                </TouchableOpacity>
              ))}
            </View>
          )}

          {/* Messages */}
          {messages.map((m, i) => (
            <View key={i} style={[styles.msgRow, m.role === 'user' && styles.msgRowUser]}>
              {m.role === 'assistant' && (
                <View style={styles.avatar}>
                  <Ionicons name="sparkles" size={14} color="#FF6B00" />
                </View>
              )}
              <View style={[styles.bubble, m.role === 'user' ? styles.bubbleUser : styles.bubbleAI]}>
                <Text style={[styles.bubbleText, m.role === 'user' && styles.bubbleTextUser]}>
                  {m.content}
                </Text>
              </View>
            </View>
          ))}

          {/* Loading */}
          {loading && (
            <View style={styles.msgRow}>
              <View style={styles.avatar}>
                <Ionicons name="sparkles" size={14} color="#FF6B00" />
              </View>
              <View style={styles.bubbleAI}>
                <ActivityIndicator size="small" color="#FF6B00" />
              </View>
            </View>
          )}
        </ScrollView>

        {/* Input */}
        <View style={styles.inputRow}>
          <TextInput
            style={styles.input}
            placeholder={t("Posez votre question...")}
            placeholderTextColor="#8A8A8A"
            value={input}
            onChangeText={setInput}
            multiline
            onSubmitEditing={() => sendMessage()}
          />
          <TouchableOpacity
            style={[styles.sendBtn, !input.trim() && styles.sendBtnDisabled]}
            onPress={() => sendMessage()}
            disabled={!input.trim() || loading}
          >
            <Ionicons name="send" size={18} color="#fff" />
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>

    </SafeAreaView>
  );
}

const styles = themed(StyleSheet.create({
  container:          { flex: 1, backgroundColor: '#FFFFFF' },

  header:             { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingTop: 16, paddingBottom: 14, borderBottomWidth: 1, borderBottomColor: '#F0F0F0' },
  backBtn:            { width: 38, height: 38, borderRadius: 19, backgroundColor: '#F8F8F8', alignItems: 'center', justifyContent: 'center' },
  headerCenter:       { flexDirection: 'row', alignItems: 'center', gap: 10 },
  avatarDot:          { width: 38, height: 38, borderRadius: 19, backgroundColor: '#FF6B00', alignItems: 'center', justifyContent: 'center' },
  headerTitle:        { fontSize: 15, fontWeight: '700', color: '#0A0A0A' },
  headerSub:          { fontSize: 12, color: '#6B6B6B' },

  messages:           { flex: 1 },
  messagesContent:    { padding: 16, paddingBottom: 8 },

  suggestions:        { marginBottom: 20 },
  suggestionsTitle:   { fontSize: 12, color: '#6B6B6B', fontWeight: '600', marginBottom: 10, textTransform: 'uppercase', letterSpacing: 0.5 },
  suggestionBtn:      { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: '#F8F8F8', borderRadius: 12, padding: 12, marginBottom: 8, borderWidth: 1, borderColor: '#F0F0F0' },
  suggestionText:     { fontSize: 13, color: '#444', flex: 1 },

  msgRow:             { flexDirection: 'row', alignItems: 'flex-end', gap: 8, marginBottom: 12 },
  msgRowUser:         { flexDirection: 'row-reverse' },
  avatar:             { width: 30, height: 30, borderRadius: 15, backgroundColor: '#FFF4EE', alignItems: 'center', justifyContent: 'center' },
  bubble:             { maxWidth: '75%', borderRadius: 18, padding: 12 },
  bubbleAI:           { backgroundColor: '#F8F8F8', borderBottomLeftRadius: 4 },
  bubbleUser:         { backgroundColor: '#FF6B00', borderBottomRightRadius: 4 },
  bubbleText:         { fontSize: 14, color: '#0A0A0A', lineHeight: 20 },
  bubbleTextUser:     { color: '#fff' },

  inputRow:           { flexDirection: 'row', alignItems: 'flex-end', gap: 10, padding: 12, borderTopWidth: 1, borderTopColor: '#F0F0F0', backgroundColor: '#FFFFFF' },
  input:              { flex: 1, backgroundColor: '#F8F8F8', borderRadius: 22, paddingHorizontal: 16, paddingVertical: 10, fontSize: 14, color: '#0A0A0A', maxHeight: 100, borderWidth: 1, borderColor: '#F0F0F0' },
  sendBtn:            { width: 42, height: 42, borderRadius: 21, backgroundColor: '#FF6B00', alignItems: 'center', justifyContent: 'center' },
  sendBtnDisabled:    { backgroundColor: '#F0F0F0' },
}));