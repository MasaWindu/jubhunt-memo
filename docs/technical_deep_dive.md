# 就活メモ プロジェクト詳細ファイル別解説 (v1.0.6)

本ドキュメントは、「就活メモ」プロジェクトを構成する全ファイルの内部構造、ロジック、および設計意図を、一ファイルずつ極めて詳細に解説した技術リファレンスです。

---

## 1. 📂 src/navigation (ナビゲーション)

### [TabNavigator.tsx](file:///c:/Users/masat/Desktop/syukatsu_memo/src/navigation/TabNavigator.tsx)
- **役割**: アプリの根幹となるルーティングとベースUIの構築。
- **詳細**:
    - `AppNavigator`: アプリ起動時に `settingsStorage` から `isOnboardingComplete` を確認し、初回なら `UsageGuide`、完了済みなら `MainTabs` を初期表示します。
    - `TabNavigator`: 5つのメインタブ（企業メモ、カレンダー、ランキング、マップ、設定）を管理。
    - **カスタムTabバナー**: AdMobのバナー広告をタブバーの直下に配置するため、標準の `BottomTabBar` をラップしたカスタムコンポーネントを実装しています。
    - **StandardHeader**: 各画面で共通のデザインを維持するためのカスタムヘッダ。iOS/Androidのノッチ（Safe Area）を考慮した余白調整を自動で行います。

---

## 2. 📂 src/screens (画面ロジック)

### [MemoScreen.tsx](file:///c:/Users/masat/Desktop/syukatsu_memo/src/screens/MemoScreen.tsx)
- **機能**: 企業一覧の管理。
- **ロジック**:
    - **検索フィルタ**: 企業名と所在地（都道府県）の両方に対して、大文字小文字を区別せず部分一致検索を行います。
    - **一括選択モード**: カードの長押しで発動。`Set<string>` を使用して選択状態のIDを管理し、ヘッダーに「削除(数)」ボタンを表示します。
    - **Fab**: 右下のフローティングボタンから `AddCompany` 画面へ遷移。

### [AddCompanyScreen.tsx](file:///c:/Users/masat/Desktop/syukatsu_memo/src/screens/AddCompanyScreen.tsx)
- **機能**: 企業の新規登録・編集。
- **抽出ロジック**:
    - `extractJobDetailsFromUrl`: URLを入力すると `geminiService` を呼び出し、AIがHTMLから情報を抽出（給与、休日、勤務地、福利厚生など）。
    - **勤務地の自動マッピング**: 自由記述のテキストから 47 都道府県を `CITY_TO_PREFECTURE` マップ等を用いて抽出し、都道府県選択を自動でオンにします。
    - **年間休日の自然言語解析**: メモ欄（holidayNote）に入力された内容（例：完全週休2日、祝日、夏季、年末年始）を解析し、日本の標準的な休日数（120日〜等）を自動計算して反映する高度なアルゴリズムを搭載。「土曜日・日曜日」といった曜日の明記からも週休2日（104日）を正しく判定します。
    - **保存時のロゴ取得**: `coverImage` が未設定の場合、保存ボタン押下時に `logoService` を呼び出し、自動で企業のロゴ画像を特定します。

### [RankingScreen.tsx](file:///c:/Users/masat/Desktop/syukatsu_memo/src/screens/RankingScreen.tsx)
- **機能**: ユーザーの価値観に基づいた企業のランク付け。
- **計算アルゴリズム**:
    - `calculateScore`: 各項目（給与・休日・立地・志望度）を 0〜10 点に正規化した後、ユーザーが設定した「重要度（重み）」を用いて加重平均を算出。
    - **立地スコア詳細**: 第一希望地一致(10点)、同地方(7点)、異地方(4点)と、UI上の位置情報から点数を動的に決定。

### [CalendarScreen.tsx](file:///c:/Users/masat/Desktop/syukatsu_memo/src/screens/CalendarScreen.tsx)
- **機能**: 選考スケジュールのカレンダー表示。
- **詳細**:
    - `renderDay`: `react-native-calendars` の各日付セルをカスタム描画。その日に予定がある場合、最大2件まで「ES締」「面接」といったミニラベルを表示します。
    - **ローカライズ**: 日本語 (`jp`) と英語 (`en`) の `LocaleConfig` を保持。

### [MapScreen.tsx](file:///c:/Users/masat/Desktop/syukatsu_memo/src/screens/MapScreen.tsx)
- **機能**: 拠点の地理的な可視化。
- **詳細**:
    - **SVG描画**: `react-native-svg` を使い、全47都道府県のパスを `regions.ts` から読み込み描画。
    - **ピン表示**: 各都道府県の `PREFECTURE_CENTERS` 座標に、その地域にある拠点数をサークルバッジで表示。

---

## 3. 📂 src/services (ビジネスロジック・API)

### [notificationService.ts](file:///c:/Users/masat/Desktop/syukatsu_memo/src/services/notificationService.ts)
- **役割**: プッシュ通知の予約と管理。
- **アルゴリズム**: `rules` (例：1日前 20時) に基づき、イベントの日時 (`YYYY-MM-DD`) から `rule.daysBefore` を減算した日付の `rule.hour:rule.minute` に通知をセットします。

### [logoService.ts](file:///c:/Users/masat/Desktop/syukatsu_memo/src/services/logoService.ts)
- **役割**: 企業名からのロゴ検索。
- **詳細ロジック**:
    - **多重検索戦略**: Wikipedia画像検索を第1優先、Wikidata P154を第2優先として実行。
    - **ドメインヒント**: URL（`recruitUrl`）からドメイン名（例: nintendo）を抽出し、画像選定の重み付けに使用します。
    - **重み付けランキング**: 「会社名/ドメイン名」と「logo」の両方を含むファイルを最優先（5点）、次にロゴのみ、名前のみの順でスコアリングし、最も関連性の高い画像を選択します。
    - **ノイズ除去**: CESA（コンピュータエンターテインメント協会）などの業界団体ロゴや共通アイコンをブラックリスト化し、誤配分を防止。

### [geminiService.ts](file:///c:/Users/masat/Desktop/syukatsu_memo/src/services/geminiService.ts)
- **役割**: AIによる求人票解析。
- **詳細**: Supabase Edge Functions をプロキシとして使用し、ユーザーの学歴情報を付帯情報として渡すことで、最適な初任給データを抽出します。

---

## 4. 📂 src/components (共通UI)

### [CompanyCard.tsx](file:///c:/Users/masat/Desktop/syukatsu_memo/src/components/CompanyCard.tsx)
- 企業一覧/ランキングで使用。`isSelectionMode` プロップによりチェックボックスの表示を切り替えます。ロゴがない場合は企業名からハッシュ生成した色でプレースホルダーを表示。

### [AddEventModal.tsx](file:///c:/Users/masat/Desktop/syukatsu_memo/src/components/AddEventModal.tsx)
- 全画面から呼び出し可能なイベント登録用モーダル。インラインカレンダーでの日付選択をサポート。

### [EmotionPicker.tsx](file:///c:/Users/masat/Desktop/syukatsu_memo/src/components/EmotionPicker.tsx)
- 志望度（感情ログ）を 0〜100 で選択。33、66を閾値として、顔文字とラベルを動的に変化させます。

---

## 5. 📂 src/storage (データ永続化)

- **memoStorage.ts**: 企業データの保存。日付文字列を `Date` オブジェクトに復元するマップ処理を含む。
- **eventStorage.ts**: 予定の保存。保存と同時に `rescheduleAllNotifications` を呼び出し、通知タイミングを最新化。
- **settingsStorage.ts**: ユーザー設定の保存。デフォルト設定とのマージ機能を持ち、アップデートによるキー欠損を防ぎます。

---

## 6. 📂 src/theme (デザインシステム)

- **index.ts**: `palettes` オブジェクトにより、blue, green, purple, orange の4色のトークン（背景色、プライマリ色、ロゴ背景色）を厳密に定義。
- **ThemeContext.tsx**: アプリ全体に配色トークンを配信。設定画面での変更を即時に全コンポーネントへ反映します。

---

## 📂 assets (リソース)
- **pen.png, calendar.png, chart.png, map.png, gear.png**: タブバーで使用される特製カスタムアイコン画像。
