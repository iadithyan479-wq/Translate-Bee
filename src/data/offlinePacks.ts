import { EmergencyPhrase, PhraseCategory } from '../types';

export const PHRASE_CATEGORIES: { id: PhraseCategory; label: string }[] = [
  { id: 'medical', label: 'Medical' },
  { id: 'safety', label: 'Police & Safety' },
  { id: 'transit', label: 'Transit' },
  { id: 'dietary', label: 'Allergies & Food' },
  { id: 'lodging', label: 'Lodging' },
  { id: 'basics', label: 'Everyday Basics' },
];

export const EMERGENCY_PHRASES: EmergencyPhrase[] = [
  // MEDICAL
  {
    id: 'med-doctor',
    category: 'medical',
    urgent: true,
    translations: {
      en: { text: 'I need a doctor immediately.' },
      es: { text: 'Necesito un médico de inmediato.' },
      ja: { text: 'すぐに医者が必要です。', phonetic: 'Sugu ni isha ga hitsuyō desu.' },
      fr: { text: "J'ai besoin d'un médecin immédiatement." },
      de: { text: 'Ich brauche sofort einen Arzt.' },
      zh: { text: '我立刻需要看医生。', phonetic: 'Wǒ lìkè xūyào kàn yīshēng.' },
      it: { text: 'Ho bisogno di un medico immediatamente.' },
      pt: { text: 'Preciso de um médico imediatamente.' },
    },
  },
  {
    id: 'med-ambulance',
    category: 'medical',
    urgent: true,
    translations: {
      en: { text: 'Please call an ambulance.' },
      es: { text: 'Por favor, llame a una ambulancia.' },
      ja: { text: '救急車を呼んでください。', phonetic: 'Kyūkyūsha o yonde kudasai.' },
      fr: { text: 'Appelez une ambulance, s’il vous plaît.' },
      de: { text: 'Bitte rufen Sie einen Krankenwagen.' },
      zh: { text: '请叫救护车。', phonetic: 'Qǐng jiào jiùhùchē.' },
      it: { text: 'Per favore, chiami un’ambulanza.' },
      pt: { text: 'Por favor, chame uma ambulância.' },
    },
  },
  {
    id: 'med-hospital',
    category: 'medical',
    urgent: true,
    translations: {
      en: { text: 'Where is the nearest hospital?' },
      es: { text: '¿Dónde está el hospital más cercano?' },
      ja: { text: '一番近い病院はどこですか？', phonetic: 'Ichiban chikai byōin wa doko desu ka?' },
      fr: { text: 'Où est l’hôpital le plus proche ?' },
      de: { text: 'Wo ist das nächste Krankenhaus?' },
      zh: { text: '最近的医院在哪里？', phonetic: 'Zuìjìn de yīyuàn zài nǎlǐ?' },
      it: { text: 'Dov’è l’ospedale più vicino?' },
      pt: { text: 'Onde fica o hospital mais próximo?' },
    },
  },
  {
    id: 'med-pharmacy',
    category: 'medical',
    translations: {
      en: { text: 'Where is the nearest pharmacy?' },
      es: { text: '¿Dónde está la farmacia más cercana?' },
      ja: { text: '一番近い薬局はどこですか？', phonetic: 'Ichiban chikai yakkyoku wa doko desu ka?' },
      fr: { text: 'Où est la pharmacie la plus proche ?' },
      de: { text: 'Wo ist die nächste Apotheke?' },
      zh: { text: '最近的药店在哪里？', phonetic: 'Zuìjìn de yàodiàn zài nǎlǐ?' },
      it: { text: 'Dov’è la farmacia più vicina?' },
      pt: { text: 'Onde fica a farmácia mais próxima?' },
    },
  },
  {
    id: 'med-allergic-med',
    category: 'medical',
    urgent: true,
    translations: {
      en: { text: 'I am allergic to penicillin.' },
      es: { text: 'Soy alérgico a la penicilina.' },
      ja: { text: 'ペニシリンにアレルギーがあります。', phonetic: 'Penishirin ni arerugī ga arimasu.' },
      fr: { text: 'Je suis allergique à la pénicilline.' },
      de: { text: 'Ich bin allergisch gegen Penicillin.' },
      zh: { text: '我对青霉素过敏。', phonetic: 'Wǒ duì qīngméisù guòmǐn.' },
      it: { text: 'Sono allergico alla penicillina.' },
      pt: { text: 'Sou alérgico a penicilina.' },
    },
  },

  // SAFETY & POLICE
  {
    id: 'safe-help',
    category: 'safety',
    urgent: true,
    translations: {
      en: { text: 'Help! Please call the police.' },
      es: { text: '¡Ayuda! Por favor, llame a la policía.' },
      ja: { text: '助けて！警察を呼んでください。', phonetic: 'Tasukete! Keisatsu o yonde kudasai.' },
      fr: { text: 'Au secours ! Appelez la police, s’il vous plaît.' },
      de: { text: 'Hilfe! Bitte rufen Sie die Polizei.' },
      zh: { text: '救命！请报警。', phonetic: 'Jiùmìng! Qǐng bàojǐng.' },
      it: { text: 'Aiuto! Per favore, chiami la polizia.' },
      pt: { text: 'Socorro! Por favor, chame a polícia.' },
    },
  },
  {
    id: 'safe-passport',
    category: 'safety',
    urgent: true,
    translations: {
      en: { text: 'I lost my passport. Where is the embassy?' },
      es: { text: 'Perdí mi pasaporte. ¿Dónde está la embajada?' },
      ja: { text: 'パスポートをなくしました。大使館はどこですか？', phonetic: 'Pasupōto o nakushimashita. Taishikan wa doko desu ka?' },
      fr: { text: "J'ai perdu mon passeport. Où est l'ambassade ?" },
      de: { text: 'Ich habe meinen Reisepass verloren. Wo ist die Botschaft?' },
      zh: { text: '我的护照丢了。大使馆在哪里？', phonetic: 'Wǒ de hùzhào diū le. Dàshǐguǎn zài nǎlǐ?' },
      it: { text: 'Ho perso il passaporto. Dov’è l’ambasciata?' },
      pt: { text: 'Perdi meu passaporte. Onde fica a embaixada?' },
    },
  },
  {
    id: 'safe-lost',
    category: 'safety',
    translations: {
      en: { text: 'I am lost. Can you help me find this address?' },
      es: { text: 'Estoy perdido. ¿Puede ayudarme a encontrar esta dirección?' },
      ja: { text: '道に迷いました。この住所を探すのを手伝っていただけますか？', phonetic: 'Michi ni mayoimashita. Kono jūsho o sagasu no o tetsudatte itadakemasu ka?' },
      fr: { text: 'Je suis perdu. Pouvez-vous m’aider à trouver cette adresse ?' },
      de: { text: 'Ich habe mich verlaufen. Können Sie mir helfen, diese Adresse zu finden?' },
      zh: { text: '我迷路了。您能帮我找这个地址吗？', phonetic: 'Wǒ mílù le. Nín néng bāng wǒ zhǎo zhège dìzhǐ ma?' },
      it: { text: 'Mi sono perso. Può aiutarmi a trovare questo indirizzo?' },
      pt: { text: 'Estou perdido. Pode me ajudar a encontrar este endereço?' },
    },
  },
  {
    id: 'safe-stolen',
    category: 'safety',
    urgent: true,
    translations: {
      en: { text: 'My bag was stolen.' },
      es: { text: 'Me robaron mi bolso.' },
      ja: { text: 'バッグを盗まれました。', phonetic: 'Baggu o nusumaremashita.' },
      fr: { text: 'On m’a volé mon sac.' },
      de: { text: 'Meine Tasche wurde gestohlen.' },
      zh: { text: '我的包被偷了。', phonetic: 'Wǒ de bāo bèi tōu le.' },
      it: { text: 'Mi hanno rubato la borsa.' },
      pt: { text: 'Minha bolsa foi roubada.' },
    },
  },

  // TRANSIT
  {
    id: 'trn-station',
    category: 'transit',
    translations: {
      en: { text: 'How do I get to the train station?' },
      es: { text: '¿Cómo llego a la estación de tren?' },
      ja: { text: '駅へはどう行けばいいですか？', phonetic: 'Eki e wa dō ikeba ii desu ka?' },
      fr: { text: 'Comment puis-je aller à la gare ?' },
      de: { text: 'Wie komme ich zum Bahnhof?' },
      zh: { text: '去火车站怎么走？', phonetic: 'Qù huǒchēzhàn zěnme zǒu?' },
      it: { text: 'Come arrivo alla stazione dei treni?' },
      pt: { text: 'Como chego à estação de trem?' },
    },
  },
  {
    id: 'trn-airport',
    category: 'transit',
    translations: {
      en: { text: 'Please take me to the airport.' },
      es: { text: 'Por favor, lléveme al aeropuerto.' },
      ja: { text: '空港までお願いします。', phonetic: 'Kūkō made onegaishimasu.' },
      fr: { text: 'Emmenez-moi à l’aéroport, s’il vous plaît.' },
      de: { text: 'Bitte bringen Sie mich zum Flughafen.' },
      zh: { text: '请送我去机场。', phonetic: 'Qǐng sòng wǒ qù jīchǎng.' },
      it: { text: 'Per favore, mi porti in aeroporto.' },
      pt: { text: 'Por favor, me leve ao aeroporto.' },
    },
  },
  {
    id: 'trn-ticket',
    category: 'transit',
    translations: {
      en: { text: 'One round-trip ticket, please.' },
      es: { text: 'Un boleto de ida y vuelta, por favor.' },
      ja: { text: '往復切符を1枚ください。', phonetic: 'Ōfuku kippu o ichi-mai kudasai.' },
      fr: { text: 'Un billet aller-retour, s’il vous plaît.' },
      de: { text: 'Ein Hin- und Rückfahrticket, bitte.' },
      zh: { text: '请给我一张往返票。', phonetic: 'Qǐng gěi wǒ yī zhāng wǎngfǎn piào.' },
      it: { text: 'Un biglietto di andata e ritorno, per favore.' },
      pt: { text: 'Uma passagem de ida e volta, por favor.' },
    },
  },
  {
    id: 'trn-platform',
    category: 'transit',
    translations: {
      en: { text: 'Which platform does this train leave from?' },
      es: { text: '¿De qué andén sale este tren?' },
      ja: { text: 'この電車は何番線から出発しますか？', phonetic: 'Kono densha wa nan-bansen kara shuppatsu shimasu ka?' },
      fr: { text: 'De quel quai part ce train ?' },
      de: { text: 'Von welchem Gleis fährt dieser Zug ab?' },
      zh: { text: '这趟火车在几号站台发车？', phonetic: 'Zhè tàng huǒchē zài jǐ hào zhàntái fāchē?' },
      it: { text: 'Da quale binario parte questo treno?' },
      pt: { text: 'De qual plataforma parte este trem?' },
    },
  },

  // DIETARY & ALLERGIES
  {
    id: 'diet-nuts',
    category: 'dietary',
    urgent: true,
    translations: {
      en: { text: 'I have a severe nut allergy.' },
      es: { text: 'Tengo una alergia grave a los frutos secos.' },
      ja: { text: '重度のナッツアレルギーがあります。', phonetic: 'Jūdo no nattsu arerugī ga arimasu.' },
      fr: { text: 'J’ai une allergie grave aux noix.' },
      de: { text: 'Ich habe eine schwere Nussallergie.' },
      zh: { text: '我对坚果严重过敏。', phonetic: 'Wǒ duì jiānguǒ yánzhòng guòmǐn.' },
      it: { text: 'Ho una grave allergia alla frutta secca.' },
      pt: { text: 'Tenho alergia grave a nozes.' },
    },
  },
  {
    id: 'diet-vegetarian',
    category: 'dietary',
    translations: {
      en: { text: 'I do not eat meat or seafood.' },
      es: { text: 'No como carne ni mariscos.' },
      ja: { text: '肉と魚介類は食べられません。', phonetic: 'Niku to gyokairui wa taberaremasen.' },
      fr: { text: 'Je ne mange ni viande ni fruits de mer.' },
      de: { text: 'Ich esse kein Fleisch und keine Meeresfrüchte.' },
      zh: { text: '我不吃肉类和海鲜。', phonetic: 'Wǒ bù chī ròulèi hé hǎixiān.' },
      it: { text: 'Non mangio carne né pesce.' },
      pt: { text: 'Não como carne nem frutos do mar.' },
    },
  },
  {
    id: 'diet-bill',
    category: 'dietary',
    translations: {
      en: { text: 'Could we have the bill, please?' },
      es: { text: '¿Nos trae la cuenta, por favor?' },
      ja: { text: 'お会計をお願いします。', phonetic: 'Okaikei o onegaishimasu.' },
      fr: { text: "L'addition, s'il vous plaît." },
      de: { text: 'Die Rechnung, bitte.' },
      zh: { text: '请结账。', phonetic: 'Qǐng jiézhàng.' },
      it: { text: 'Il conto, per favore.' },
      pt: { text: 'A conta, por favor.' },
    },
  },

  // LODGING
  {
    id: 'ldg-checkin',
    category: 'lodging',
    translations: {
      en: { text: 'I have a reservation under my name.' },
      es: { text: 'Tengo una reserva a mi nombre.' },
      ja: { text: '予約をしています。', phonetic: 'Yoyaku o shite imasu.' },
      fr: { text: 'J’ai une réservation à mon nom.' },
      de: { text: 'Ich habe eine Reservierung auf meinen Namen.' },
      zh: { text: '我有预订房间。', phonetic: 'Wǒ yǒu yùdìng fángjiān.' },
      it: { text: 'Ho una prenotazione a mio nome.' },
      pt: { text: 'Tenho uma reserva em meu nome.' },
    },
  },
  {
    id: 'ldg-wifi',
    category: 'lodging',
    translations: {
      en: { text: 'What is the Wi-Fi password?' },
      es: { text: '¿Cuál es la contraseña del Wi-Fi?' },
      ja: { text: 'Wi-Fiのパスワードは何ですか？', phonetic: 'Waifai no pasuwādo wa nan desu ka?' },
      fr: { text: 'Quel est le mot de passe du Wi-Fi ?' },
      de: { text: 'Wie lautet das WLAN-Passwort?' },
      zh: { text: 'Wi-Fi密码是什么？', phonetic: 'Wi-Fi mìmǎ shì shénme?' },
      it: { text: 'Qual è la password del Wi-Fi?' },
      pt: { text: 'Qual é a senha do Wi-Fi?' },
    },
  },

  // EVERYDAY BASICS
  {
    id: 'bas-hello',
    category: 'basics',
    translations: {
      en: { text: 'Hello, nice to meet you.' },
      es: { text: 'Hola, mucho gusto.' },
      ja: { text: 'こんにちは、はじめまして。', phonetic: 'Konnichiwa, hajimemashite.' },
      fr: { text: 'Bonjour, enchanté.' },
      de: { text: 'Hallo, freut mich, Sie kennenzulernen.' },
      zh: { text: '你好，很高兴认识你。', phonetic: 'Nǐ hǎo, hěn gāoxìng rènshi nǐ.' },
      it: { text: 'Ciao, piacere di conoscerti.' },
      pt: { text: 'Olá, prazer em conhecê-lo.' },
    },
  },
  {
    id: 'bas-thanks',
    category: 'basics',
    translations: {
      en: { text: 'Thank you very much.' },
      es: { text: 'Muchas gracias.' },
      ja: { text: 'どうもありがとうございます。', phonetic: 'Dōmo arigatō gozaimasu.' },
      fr: { text: 'Merci beaucoup.' },
      de: { text: 'Vielen Dank.' },
      zh: { text: '非常感谢。', phonetic: 'Fēicháng gǎnxiè.' },
      it: { text: 'Grazie mille.' },
      pt: { text: 'Muito obrigado.' },
    },
  },
  {
    id: 'bas-price',
    category: 'basics',
    translations: {
      en: { text: 'How much does this cost?' },
      es: { text: '¿Cuánto cuesta esto?' },
      ja: { text: 'これはいくらですか？', phonetic: 'Kore wa ikura desu ka?' },
      fr: { text: 'Combien coûte ceci ?' },
      de: { text: 'Wie viel kostet das?' },
      zh: { text: '这个多少钱？', phonetic: 'Zhège duōshǎo qián?' },
      it: { text: 'Quanto costa questo?' },
      pt: { text: 'Quanto custa isso?' },
    },
  },
  {
    id: 'bas-restroom',
    category: 'basics',
    translations: {
      en: { text: 'Excuse me, where is the restroom?' },
      es: { text: 'Disculpe, ¿dónde está el baño?' },
      ja: { text: 'すみません、トイレはどこですか？', phonetic: 'Sumimasen, toire wa doko desu ka?' },
      fr: { text: 'Excusez-moi, où sont les toilettes ?' },
      de: { text: 'Entschuldigung, wo ist die Toilette?' },
      zh: { text: '请问洗手间在哪里？', phonetic: 'Qǐngwèn xǐshǒujiān zài nǎlǐ?' },
      it: { text: 'Mi scusi, dov’è il bagno?' },
      pt: { text: 'Com licença, onde fica o banheiro?' },
    },
  },
  {
    id: 'bas-slowly',
    category: 'basics',
    translations: {
      en: { text: 'Could you please speak more slowly?' },
      es: { text: '¿Podría hablar más despacio, por favor?' },
      ja: { text: 'もう少しゆっくり話していただけますか？', phonetic: 'Mō sukoshi yukkuri hanashite itadakemasu ka?' },
      fr: { text: 'Pourriez-vous parler plus lentement, s’il vous plaît ?' },
      de: { text: 'Könnten Sie bitte langsamer sprechen?' },
      zh: { text: '请您说慢一点好吗？', phonetic: 'Qǐng nín shuō màn yīdiǎn hǎo ma?' },
      it: { text: 'Potrebbe parlare più lentamente, per favore?' },
      pt: { text: 'Você poderia falar mais devagar, por favor?' },
    },
  },
  {
    id: 'bas-card',
    category: 'basics',
    translations: {
      en: { text: 'Do you accept credit cards?' },
      es: { text: '¿Aceptan tarjetas de crédito?' },
      ja: { text: 'クレジットカードは使えますか？', phonetic: 'Kurejitto kādo wa tsukaemasu ka?' },
      fr: { text: 'Acceptez-vous les cartes de crédit ?' },
      de: { text: 'Akzeptieren Sie Kreditkarten?' },
      zh: { text: '你们接受信用卡吗？', phonetic: 'Nǐmen jiēshòu xìnyòngkǎ ma?' },
      it: { text: 'Accettate carte di credito?' },
      pt: { text: 'Vocês aceitam cartão de crédito?' },
    },
  },
];

// Core offline bilingual travel glossary for word/phrase lookup across the 8 bundled packs
const OFFLINE_LEXICON: Record<string, Record<string, string>> = {
  hello: { en: 'Hello', es: 'Hola', ja: 'こんにちは', fr: 'Bonjour', de: 'Hallo', zh: '你好', it: 'Ciao', pt: 'Olá' },
  goodbye: { en: 'Goodbye', es: 'Adiós', ja: 'さようなら', fr: 'Au revoir', de: 'Auf Wiedersehen', zh: '再见', it: 'Arrivederci', pt: 'Adeus' },
  please: { en: 'Please', es: 'Por favor', ja: 'お願いします', fr: "S'il vous plaît", de: 'Bitte', zh: '请', it: 'Per favore', pt: 'Por favor' },
  thanks: { en: 'Thank you', es: 'Gracias', ja: 'ありがとう', fr: 'Merci', de: 'Danke', zh: '谢谢', it: 'Grazie', pt: 'Obrigado' },
  yes: { en: 'Yes', es: 'Sí', ja: 'はい', fr: 'Oui', de: 'Ja', zh: '是的', it: 'Sì', pt: 'Sim' },
  no: { en: 'No', es: 'No', ja: 'いいえ', fr: 'Non', de: 'Nein', zh: '不是', it: 'No', pt: 'Não' },
  help: { en: 'Help', es: 'Ayuda', ja: '助けて', fr: 'Aide', de: 'Hilfe', zh: '帮助', it: 'Aiuto', pt: 'Ajuda' },
  water: { en: 'Water', es: 'Agua', ja: '水', fr: 'Eau', de: 'Wasser', zh: '水', it: 'Acqua', pt: 'Água' },
  food: { en: 'Food', es: 'Comida', ja: '食べ物', fr: 'Nourriture', de: 'Essen', zh: '食物', it: 'Cibo', pt: 'Comida' },
  hotel: { en: 'Hotel', es: 'Hotel', ja: 'ホテル', fr: 'Hôtel', de: 'Hotel', zh: '酒店', it: 'Albergo', pt: 'Hotel' },
  taxi: { en: 'Taxi', es: 'Taxi', ja: 'タクシー', fr: 'Taxi', de: 'Taxi', zh: '出租车', it: 'Taxi', pt: 'Táxi' },
  train: { en: 'Train', es: 'Tren', ja: '電車', fr: 'Train', de: 'Zug', zh: '火车', it: 'Treno', pt: 'Trem' },
  airport: { en: 'Airport', es: 'Aeropuerto', ja: '空港', fr: 'Aéroport', de: 'Flughafen', zh: '机场', it: 'Aeroporto', pt: 'Aeroporto' },
  hospital: { en: 'Hospital', es: 'Hospital', ja: '病院', fr: 'Hôpital', de: 'Krankenhaus', zh: '医院', it: 'Ospedale', pt: 'Hospital' },
  police: { en: 'Police', es: 'Policía', ja: '警察', fr: 'Police', de: 'Polizei', zh: '警察', it: 'Polizia', pt: 'Polícia' },
  doctor: { en: 'Doctor', es: 'Médico', ja: '医者', fr: 'Médecin', de: 'Arzt', zh: '医生', it: 'Medico', pt: 'Médico' },
  pharmacy: { en: 'Pharmacy', es: 'Farmacia', ja: '薬局', fr: 'Pharmacie', de: 'Apotheke', zh: '药店', it: 'Farmacia', pt: 'Farmácia' },
  restroom: { en: 'Restroom', es: 'Baño', ja: 'トイレ', fr: 'Toilettes', de: 'Toilette', zh: '洗手间', it: 'Bagno', pt: 'Banheiro' },
  bill: { en: 'Bill', es: 'Cuenta', ja: 'お会計', fr: 'Addition', de: 'Rechnung', zh: '账单', it: 'Conto', pt: 'Conta' },
  ticket: { en: 'Ticket', es: 'Boleto', ja: '切符', fr: 'Billet', de: 'Ticket', zh: '票', it: 'Biglietto', pt: 'Bilhete' },
  left: { en: 'Left', es: 'Izquierda', ja: '左', fr: 'Gauche', de: 'Links', zh: '左', it: 'Sinistra', pt: 'Esquerda' },
  right: { en: 'Right', es: 'Derecha', ja: '右', fr: 'Droite', de: 'Rechts', zh: '右', it: 'Destra', pt: 'Direita' },
  where: { en: 'Where', es: 'Dónde', ja: 'どこ', fr: 'Où', de: 'Wo', zh: '哪里', it: 'Dove', pt: 'Onde' },
  howmuch: { en: 'How much', es: 'Cuánto', ja: 'いくら', fr: 'Combien', de: 'Wie viel', zh: '多少钱', it: 'Quanto', pt: 'Quanto' },
  sorry: { en: 'Excuse me / Sorry', es: 'Disculpe', ja: 'すみません', fr: 'Excusez-moi', de: 'Entschuldigung', zh: '对不起', it: 'Mi scusi', pt: 'Desculpe' },
  coffee: { en: 'Coffee', es: 'Café', ja: 'コーヒー', fr: 'Café', de: 'Kaffee', zh: '咖啡', it: 'Caffè', pt: 'Café' },
  passport: { en: 'Passport', es: 'Pasaporte', ja: 'パスポート', fr: 'Passeport', de: 'Reisepass', zh: '护照', it: 'Passaporto', pt: 'Passaporte' },
  emergency: { en: 'Emergency', es: 'Emergencia', ja: '緊急', fr: 'Urgence', de: 'Notfall', zh: '紧急情况', it: 'Emergenza', pt: 'Emergência' },
};

function normalize(str: string): string {
  return str
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[?!.,¡¿。、？！]/g, '')
    .trim();
}

export interface OfflineTranslationResult {
  translatedText: string;
  phonetic?: string;
  matched: 'exact' | 'phrase' | 'lexicon' | 'unavailable';
}

export function translateOffline(
  input: string,
  sourceLang: string,
  targetLang: string
): OfflineTranslationResult {
  const normInput = normalize(input);
  if (!normInput) {
    return { translatedText: '', matched: 'unavailable' };
  }

  // 1. Exact or substring match against bundled 8-language travel phrasebook
  let bestPhrase: EmergencyPhrase | null = null;
  let bestScore = 0;

  for (const phrase of EMERGENCY_PHRASES) {
    const srcEntry = phrase.translations[sourceLang] || phrase.translations.en;
    const tgtEntry = phrase.translations[targetLang];
    if (!srcEntry || !tgtEntry) continue;

    const normSrc = normalize(srcEntry.text);
    if (normSrc === normInput) {
      return {
        translatedText: tgtEntry.text,
        phonetic: tgtEntry.phonetic,
        matched: 'exact',
      };
    }

    // Token overlap similarity
    const inputWords = normInput.split(/\s+/).filter((w) => w.length > 2);
    const phraseWords = normSrc.split(/\s+/).filter((w) => w.length > 2);
    if (inputWords.length > 0 && phraseWords.length > 0) {
      const overlap = inputWords.filter((w) => phraseWords.includes(w)).length;
      const score = overlap / Math.max(inputWords.length, phraseWords.length);
      if (score > bestScore) {
        bestScore = score;
        bestPhrase = phrase;
      }
    }
  }

  if (bestPhrase && bestScore >= 0.5 && bestPhrase.translations[targetLang]) {
    return {
      translatedText: bestPhrase.translations[targetLang].text,
      phonetic: bestPhrase.translations[targetLang].phonetic,
      matched: 'phrase',
    };
  }

  // 2. Lexicon match for single words or short travel terms
  const tokens = normInput.split(/\s+/);
  const translatedParts: string[] = [];
  let hits = 0;

  for (const token of tokens) {
    let foundWord: string | null = null;
    for (const entry of Object.values(OFFLINE_LEXICON)) {
      const srcVal = entry[sourceLang] ? normalize(entry[sourceLang]) : '';
      const enVal = normalize(entry.en);
      if ((srcVal && srcVal === token) || enVal === token) {
        if (entry[targetLang]) {
          foundWord = entry[targetLang];
          break;
        }
      }
    }
    if (foundWord) {
      translatedParts.push(foundWord);
      hits++;
    }
  }

  if (hits > 0) {
    return {
      translatedText: translatedParts.join(' '),
      matched: 'lexicon',
    };
  }

  return {
    translatedText: `Offline pack did not match "${input.trim()}". Try an Emergency Phrasebook item or disable Offline Mode for full neural translation.`,
    matched: 'unavailable',
  };
}
