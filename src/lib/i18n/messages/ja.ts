// 日本語カタログ＝**文言の型の単一ソース**。
//
// フラットな dot-key（`nav.discover` 等）で名前空間を表す。`as const` で値リテラルを保ち、
// `keyof typeof ja` を MessageKey（全文言キーの union）として t.ts/en.ts が共有する
// ＝キーの取りこぼし・タイポをコンパイル時に検出できる。
//
// 補間は `{name}` プレースホルダ（t.ts が params で置換）。
// ここに無いキーを使うと型エラーになる＝文言の所在をこのファイルに一本化する。

export const ja = {
  // 共通ナビ（SiteHeader / SiteFooter）。
  "nav.discover": "さがす",
  "nav.me": "あなたの記録",
  "nav.compose": "投稿する",
  "nav.vote": "フィードバック",
  "nav.about": "UMMMA! とは",
  "nav.menu.open": "メニューを開く",
  "nav.menu.close": "メニューを閉じる",
  "nav.home.aria": "UMMMA! トップへ",

  // 共通フッタ（SiteFooter）。
  "footer.nav.aria": "フッターナビゲーション",
  "footer.tagline": "点数じゃなく、舌が叫ぶ。食べたものを、自分の舌が言ったこととして残す味覚ログ。",

  // 一番上へ戻る（ScrollToTop）。
  "scrollToTop.aria": "一番上へ戻る",

  // PWA「ホーム画面に追加」促し（InstallPrompt）。
  "install.title": "ホーム画面に追加",
  "install.ios":
    "共有メニュー {arrow} から「ホーム画面に追加」を選ぶと、アプリのように開けます。",
  "install.tagline": "アプリのように開けます。",
  "install.add": "追加",
  "install.later": "あとで",

  // PWA 更新検知時の再起動 overlay（registerUpdate.ts・mypace 方式）。
  "update.restarting": "新しいバージョンがあります。再起動します...",

  // 汎用（複数箇所で共有）。
  "common.close": "閉じる",
  "common.retry": "再試行",

  // 相対時刻（relativeTime・PostCard/PostDetail 等で共有）。
  "time.justNow": "たった今",
  "time.minutesAgo": "{n}分前",
  "time.hoursAgo": "{n}時間前",
  "time.daysAgo": "{n}日前",

  // フィード表示（PostCard・PostMetaChips・GenreFilter・いいね/コメント数）。
  "card.photo.zoom": "写真を拡大",
  "card.photos.count": "{n}枚",
  "card.author.profile": "{name} のプロフィール",
  "card.author.profileWithId": "{name}（{id}）のプロフィール",
  "author.unnamed": "名無しさん",
  "card.readMore": "続きを読む",
  "card.engagement.like": "いいね",
  "card.engagement.comment": "コメント",
  "reaction.likes.aria": "いいね {n}",
  "reaction.comments.aria": "コメント {n}",
  "filter.remove.aria": "「{tag}」を外す",

  // フィードのグリッド（FeedGrid / DiscoverGrid / MyGrid の読み込み・空・エラー）。
  "feed.error": "フィードを読み込めませんでした。",
  "feed.empty": "まだ投稿がありません。",
  "feed.error.short": "読み込めませんでした。",
  "feed.filter.clear": "絞り込みを解除",
  "feed.tag.empty": "「#{tag}」の投稿はまだありません。",
  "discover.loading": "「{summary}」を探しています…",
  "discover.empty":
    "「{summary}」の投稿は見つかりませんでした。別のタグで試してみましょう。",

  // あなたの記録（MyGrid・自分の投稿の編集/削除）。
  "my.subject": "あなた",
  "my.empty": "まだ、あなたの記録はありません。",
  "my.edit.aria": "この投稿を編集",
  "my.delete.aria": "この投稿を削除",
  "my.edit.done": "投稿を編集しました（新しい投稿として再投稿しました）。",
  "my.delete.photoUnconfirmed":
    "投稿は削除しましたが、写真の削除を確認できませんでした（数分後に消える場合があります）。",
  "my.delete.failed": "削除できませんでした。時間をおいて再試行してください。",
  "my.firstPost": "最初の一皿を記録する",
  "my.loading.sr": "あなたの記録を読み込み中…",
  "my.delete.confirm.q": "写真ごと削除しますか？",
  "my.delete.confirm.note": "（元に戻せません）",
  "my.delete.confirm.yes": "削除",
  "my.delete.confirm.no": "やめる",
  "my.delete.deleting": "削除中…",

  // ホーム（index）ヒーロー。世界観文言＝直訳でなく意訳前提（en.ts 参照）。
  "home.hero.title": "点数じゃなく、舌が叫ぶ。",
  "home.hero.lead":
    "お菓子・ドリンク・コンビニ飯・カップ麺・外食・自作料理。食べた瞬間の味覚を、星もランキングも無しで残す味覚ログ。",
  "home.hero.sub":
    "ここは UMMMA! に置かれた味覚ログのタイムライン。みんなの記録は{link}へ。",
  "home.hero.sub.link": "さがす",

  // 投稿フローティングボタン（PostFAB）。
  "fab.compose.aria": "投稿する",

  // サイト既定メタ（MainLayout）。
  "site.description": "点数じゃなく、舌が叫ぶ。食べたものを、自分の舌が言ったこととして残す味覚ログ。",

  // 各ページのメタ（<title> / <meta description>・SEO・OGP）。
  "meta.about.title": "UMMMA! とは",
  "meta.about.description":
    "UMMMA! は、食べたものを点数やランキングに変換せず「自分の舌が言ったこと」として残す味覚ログサービスです。",
  "meta.compose.title": "投稿する — UMMMA!",
  "meta.discover.title": "さがす — UMMMA!",
  "meta.discover.description": "UMMMA! に置かれた味覚ログを、タグやキーワードでさがす。",
  "meta.me.title": "あなたの記録 — UMMMA!",
  "meta.me.description":
    "あなたが UMMMA! に置いた記録の一覧。ここから投稿を削除できます（写真ごと）。",
  "meta.u.title": "プロフィール — UMMMA!",
  "meta.u.description":
    "UMMMA! のユーザーの公開プロフィール。置いた記録と活動スタッツ（投稿・写真）を眺める。",
  "meta.vote.title": "フィードバック — UMMMA!",
  "meta.vote.description":
    "UMMMA! へのご意見・ご要望・不具合報告を、掲示板で気軽に。名前は任意。",

  // 各ページ本体のリード文（h1 は既存ナビキーを再利用）。
  "discover.lead": "UMMMA! に置かれた味覚ログを、タグでさがします。",
  "me.lead": "あなたが記録した1枚たち。削除すると、投稿と写真がいっしょに消えます。",

  // フィードバックページ（vote・掲示板2枚）。
  "vote.h1": "フィードバック",
  "vote.intro":
    "UMMMA! へのご意見・ご要望をお寄せください。名乗らずとも一件は一件、必ず目を通します。",
  "vote.note": "※ 各欄は掲示板です。気軽に書き込めます（名前は任意）。",
  "vote.board.aria": "フィードバック — {title}",
  "vote.board.features.title": "欲しい機能",
  "vote.board.features.intro": "UMMMA! にあったらいい仕組みをどうぞ。",
  "vote.board.bugs.title": "不具合報告",
  "vote.board.bugs.intro": "不具合を見つけたら、ここへ。",

  // 活動スタッツ節（AccountStats）。見出しの主語 {subject} は自分=あなた/他人=表示名。
  "stats.subject.default": "このアカウント",
  "stats.activity.heading": "{subject}の活動",
  "stats.posts.label": "投稿",
  "stats.posts.unit": "件",
  "stats.photos.label": "写真",
  "stats.photos.unit": "枚",

  // 撮影の草（ActivityHeatmap）。連続記録は {n} を別途数値 span で出すので語のみ。
  "activity.heading": "投稿の草",
  "activity.heading.note": "（直近{weeks}週）",
  "activity.streak.current": "現在の連続",
  "activity.streak.longest": "最長",
  "activity.streak.days": "日",
  "activity.legend.low": "少",
  "activity.legend.high": "多",

  // 他人の公開プロフィール島（UserProfile）。
  "profile.subject.default": "アカウント",
  "profile.subject.withId": "{name}（{id}）",
  "profile.notFound": "このアカウントのプロフィールが見つかりませんでした。",
  "profile.toDiscover": "さがすへ",
  "profile.isMe": "これはあなたの公開プロフィールです（あなたの記録へ）",
  "profile.loading.sr": "この記録を読み込み中…",
  "profile.empty": "まだ、この記録はありません。",

  // 投稿コンポーザー（Composer・島ルート）。
  // アカウント名の促し（Composer→AccountName へ渡す promptLabel）。
  "compose.account.prompt": "はじめまして。ハンドルネームは？",
  // 写真セクション（見出し・枚数・上限案内・サムネ alt・並べ替え）。
  "compose.photos.heading": "写真",
  "compose.photos.count": "{count}/{max}枚",
  "compose.photos.limitNotice":
    "写真は3枚までです。追加できる分だけ追加しました。",
  "compose.photos.thumbAlt": "{n}枚目",
  "compose.reorder.left.aria": "選択中の写真を左へ移動",
  "compose.reorder.left": "左へ",
  "compose.reorder.right.aria": "選択中の写真を右へ移動",
  "compose.reorder.right": "右へ",
  "compose.reorder.counter": "{index}枚目 / 全{total}枚",
  // フィルタ節（Composer の見出し）。
  "compose.undo": "1手戻す",
  "compose.undo.aria":
    "直前の画像編集（角度・フィルタ・クロップ・撮影日）を1手戻す",
  "compose.filter.heading": "フィルタ",
  // 撮影日節。
  "compose.shotDate.heading": "撮影日",
  "compose.shotDate.auto": "自動抽出しました。",
  "compose.shotDate.input.aria": "この写真の撮影日",
  "compose.shotDate.exclude": "撮影日を含めない",
  // 投稿種別（つくった/店で食べた/買って食べた/飲んだ）。
  "compose.postType.heading": "種別",
  "compose.meta.heading": "任意メタ",
  "compose.meta.prefecture.label": "都道府県",
  "compose.meta.prefecture.placeholder": "例: 石川県",
  "compose.meta.shop.label": "店名",
  "compose.meta.shop.placeholder": "例: 〇〇食堂",
  "compose.meta.product.label": "商品名",
  "compose.meta.product.placeholder": "例: 期間限定 明太パスタ",
  "compose.meta.price.label": "価格",
  "compose.meta.price.placeholder": "例: 398円",
  // 提供／PR／広告の明示ラベル。
  "compose.label.heading": "提供・PR表示",
  "compose.label.none": "通常投稿",
  "compose.label.provided": "提供",
  "compose.label.pr": "PR",
  "compose.label.ad": "広告",
  // 不足理由＋送信ボタン群。
  "compose.shortfall.name": "ユーザー名",
  "compose.shortfall.photo": "写真",
  "compose.shortfall.caption": "味本文",
  "compose.shortfall.postType": "種別",
  "compose.shortfall.lead": "あと ",
  "compose.shortfall.trail": "を入れると投稿できます",
  "compose.action.removeOne": "この写真を外す",
  "compose.action.resetImage": "写真を選び直す",
  "compose.submit.uploading": "写真を送信中 {done}/{total}",
  "compose.submit.publishing": "投稿中…",
  "compose.submit": "投稿する",
  // 投稿の結果メッセージ（done / error）。
  "compose.done": "投稿しました。あなたの記録へ移動します…",
  "compose.error.notConfirmed":
    "投稿を確認できませんでした。電波の良いところでもう一度お試しください（下書きは残っています）。",
  "compose.error.generic": "投稿に失敗しました。",
  "compose.error.imageLoad": "画像の読み込みに失敗しました。",

  // CropFrame（クロップ枠・回転）。
  "crop.image.alt": "クロップ対象の写真",
  "crop.rotate.label": "回転",
  "crop.rotate.left90.aria": "写真を左に90度回転",
  "crop.rotate.left90": "左90°",
  "crop.rotate.fineLeft.aria": "0.5度 左へ",
  "crop.rotate.fineRight.aria": "0.5度 右へ",
  "crop.rotate.slider.aria": "角度の微調整（0.5度きざみ）",
  "crop.rotate.right90.aria": "写真を右に90度回転",
  "crop.rotate.right90": "右90°",
  "crop.dragHint": "枠をドラッグして位置を決めてください。",

  // CaptionInput（味本文入力・ハッシュタグ補完）。
  "caption.label": "味本文",
  "caption.placeholder":
    "食べたときの感じ。ひとことでも、じっくりでも。#ラーメン のようにタグも。",
  "caption.suggest.aria": "ハッシュタグ候補",

  // FilterChips（フィルタ強度チップ）。
  "filter.strength.none": "なし",
  "filter.strength.weak": "弱",
  "filter.strength.medium": "中",
  "filter.strength.strong": "強",
  "filter.group.aria": "フィルタを重ねる",
  "filter.chip.aria": "{name}（{strength}）",

  // ImagePicker（画像の選択・撮影/アルバム）。
  "picker.shoot": "撮影",
  "picker.album": "アルバム",
  "picker.hint":
    "食べ物の写真を撮るか、アルバムから選んでください。最大3枚まで。",
  "picker.error.notImage":
    "画像ファイルを選んでください（動画は投稿できません）。",
  "picker.error.limit": "写真は3枚までです。",
  "picker.add.aria": "写真を追加",
  "picker.camera.aria": "カメラで撮影",
  "picker.gallery.aria": "アルバムから選ぶ",

  // ジャンルのタグ入力 UI（GenreTagPicker・GenreFilter）。
  "genre.heading": "ジャンル",
  "genre.presets.aria": "定番ジャンル",
  "genre.input.placeholder": "自由入力（カンマ区切りで複数可）",
  "genre.input.aria": "ジャンル",
  "genre.filter.placeholder": "タグで絞り込み（Enterで追加）",
  "genre.filter.aria": "タグで絞り込み",

  // 投稿種別（taste/postType.ts）。
  "postType.made": "つくった",
  "postType.eatOut": "店で食べた",
  "postType.bought": "買って食べた",
  "postType.drink": "飲んだ",

  // 提供／PR／広告の明示ラベル（taste/meta.ts）。
  "label.provided": "提供",
  "label.pr": "PR",
  "label.ad": "広告",

  // アカウント名（AccountName・表示/編集/nsec 取り込み）。
  "account.handle.unset": "ハンドルネーム 未設定",
  "account.name.clear": "入力をクリア",
  "account.name.import.label": "お持ちのアカウントで続ける",
  "account.name.import.placeholder": "nsec1… を貼り付け",
  "account.name.import.aria": "nsec 秘密鍵",
  "account.name.import.error.invalid":
    "nsec が正しくありません。`nsec1…` を貼り付けてください。",
  "account.name.import.help":
    "mypace 等で使っているアカウントで続けられます。情報はこの端末にだけ保存されます。",
  "account.name.import.cancel": "やめる",
  "account.name.import.submitting": "確認中…",
  "account.name.import.submit": "続ける",
  "account.name.edit.placeholder": "ハンドルネーム（あとで変えられます）",
  "account.name.edit.aria": "ハンドルネーム",
  "account.name.edit.save": "保存",
  "account.name.edit.hint":
    "ハンドルネームを決めると、見るだけでなく投稿できます。",
  "account.name.edit.haveAccount": "すでにアカウントをお持ちですか？",
  "account.name.set": "ハンドルネームを設定",
  "account.name.change": "ハンドルネームを変更",
  "account.name.changeAccount": "アカウントを変更",

  // プロフィール編集（ProfileEditor・アイコン/自己紹介/サイト/秘密鍵）。
  "account.profile.heading": "プロフィール",
  "account.profile.sub": "アイコン・自己紹介・サイト",
  "account.profile.edit": "編集",
  // 名前未登録時はトグルを disabled にし、この案内を近くに出す。
  "account.profile.editHint": "先にハンドルネームを登録してください。",
  "account.profile.icon.label": "アイコン",
  "account.profile.icon.uploading": "アップロード中…",
  "account.profile.icon.pick": "画像を選ぶ",
  "account.profile.icon.remove": "削除",
  "account.profile.icon.urlPlaceholder": "または画像 URL を貼る（https://…）",
  "account.profile.icon.urlAria": "アイコン画像 URL",
  "account.profile.icon.uploadError":
    "画像をアップロードできませんでした。時間をおいて再試行してください。",
  "account.profile.about.label": "自己紹介",
  "account.profile.about.placeholder": "好きな食べ物のことなど",
  "account.profile.sites.label": "サイト・SNS",
  "account.profile.sites.hint":
    "拡大写真の著者欄にアイコンで並びます。各人が自分のサイトへ誘導できます。",
  "account.profile.sites.urlPlaceholder": "https://…",
  "account.profile.sites.urlAria": "サイト {n} の URL",
  "account.profile.sites.clearAria": "サイト {n} をクリア",
  "account.profile.sites.moveUpAria": "サイト {n} を上へ",
  "account.profile.sites.moveDownAria": "サイト {n} を下へ",
  "account.profile.sites.removeAria": "サイト {n} を削除",
  "account.profile.sites.add": "＋ サイトを追加",
  "account.profile.nameMissing": "先に上でハンドルネームを設定してください。",
  "account.profile.saved": "保存しました。",
  "account.profile.saveError": "保存できませんでした（端末には保存済み）。",
  "account.profile.saving": "保存中…",
  "account.profile.save": "保存",
  "account.profile.nsec.label": "秘密鍵（バックアップ）",
  "account.profile.nsec.warning":
    "この鍵を控えておかないと、端末を変えたりブラウザのデータを消すと二度と戻せません。 また、この鍵を知られると、あなたの投稿をすべて操作されます。人に見せたり貼り付けたりしないでください。",
  "account.profile.nsec.codeAria": "秘密鍵（nsec）",
  "account.profile.nsec.hideAria": "秘密鍵を隠す",
  "account.profile.nsec.showAria": "秘密鍵を表示する",
  "account.profile.nsec.hide": "隠す",
  "account.profile.nsec.show": "表示",
  "account.profile.nsec.copyAria": "秘密鍵をコピーする",
  "account.profile.nsec.copy": "コピー",
  "account.profile.nsec.copied": "コピーしました",

  // 投稿詳細モーダル（PostDetail）。著者プロフィール aria は card.author.profile を再利用。
  "detail.dialog.aria": "投稿の詳細",
  "detail.photo.alt": "{caption} {n}枚目",
  "detail.photo.prev": "前の写真",
  "detail.photo.next": "次の写真",
  "detail.photo.goto": "{n}枚目を表示",
  // 翻訳ボタン（PostDetail のみ・caption を閲覧言語へオンデマンド翻訳・on-device 無料）。
  "detail.translate": "翻訳",
  "detail.translate.original": "原文を表示",
  "detail.translate.busy": "翻訳中…",
  // 投稿詳細のいいねボタン（トグル化）。取得中はこの語を {n} に差す。
  "detail.likes.loading": "取得中",
  "detail.likes.like.label": "いいね",
  "detail.likes.unlike.label": "いいね済み",
  // 未反応／反応済みでボタンの aria-label を出し分ける（押すとどうなるかを伝える）。
  "detail.likes.like.aria": "いいね {n}（押すといいね）",
  "detail.likes.unlike.aria": "いいね {n}（いいね済みです。もう一度押すと取り消す）",
  "detail.likes.sending": "いいねしています",
  "detail.likes.unsending": "いいねを取り下げています",
  "detail.likes.error": "いいねできませんでした。もう一度お試しください。",
  "detail.likes.unlike.error": "いいねを取り下げられませんでした。もう一度お試しください。",
  "detail.share.aria": "X でシェア",
  "detail.share.split.aria": "X でシェア（分割）",
  "detail.share.whole": "全文",

  // コメント欄（CommentSection）。
  "comment.section.aria": "コメント",
  "comment.heading": "コメント",
  "comment.sort.toNew": "新しい順に並べ替える",
  "comment.sort.toOld": "古い順に並べ替える",
  "comment.sort.old": "古い順",
  "comment.sort.new": "新しい順",
  "comment.loading": "読み込み中…",
  "comment.error.submit":
    "コメントを送れませんでした。少し待って試してください。",
  "comment.error.remove": "コメントを削除できませんでした。",
  "comment.empty": "まだコメントはありません",
  "comment.delete.aria": "このコメントを削除",
  "comment.delete.label": "削除",
  "comment.delete.confirm.q": "削除しますか？",
  "comment.delete.confirm.no": "やめる",
  "comment.deleting": "削除中…",
  "comment.input.aria": "コメントを入力",
  "comment.input.clear": "コメントをクリア",
  "comment.input.placeholder": "コメントを書く…",
  "comment.submit": "コメント",
  "comment.submit.posting": "投稿中…",

  // 投稿の編集（EditPost）。閉じる aria は common.close、サムネ alt は compose.photos.thumbAlt を再利用。
  "edit.dialog.aria": "投稿を編集",
  "edit.heading": "投稿を編集",
  "edit.caption.label": "味本文",
  "edit.caption.placeholder": "味本文（#タグも本文に書けます）",
  "edit.error": "編集できませんでした。時間をおいて、もう一度試してください。",
  // 確認文は <strong> を挟むため断片キーに分解（ja の素のテキストはバイト一致を保つ）。
  "edit.confirm.lead": "編集すると",
  "edit.confirm.repost": "新しい投稿として再投稿",
  "edit.confirm.mid": "され、",
  "edit.confirm.has.prefix": "この投稿の",
  "edit.confirm.has.counts": "いいね {likes}・コメント {comments}",
  "edit.confirm.has.suffix": "は引き継がれません。",
  "edit.confirm.none": "元の投稿に付いたいいね・コメントは引き継がれません。",
  "edit.confirm.q": "よろしいですか？",
  "edit.back": "もどる",
  "edit.confirm.submit": "編集して再投稿",
  "edit.cancel": "やめる",
  "edit.saving": "再投稿中…",
  "edit.update": "更新する",

  // 人ごとに「フィードで減らす」コントロール（DilutionControl）。{name}=著者名・{n}=減量。
  "dilution.stop.none": "なし",
  "dilution.trigger.idle": "{name}さんの表示を調整",
  "dilution.trigger.active": "{name}さんを 1/{n} に減らし中",
  "dilution.heading": "{name}さんの投稿をフィードで減らす",
  "dilution.slider.aria": "{name}さんの投稿をフィードで減らす量",

  // 入力部品の共通文言（ResizableTextarea / ClearableInput）。account.name.clear と同義だが部品ごとに保持。
  "input.clear": "入力をクリア",
  "input.resizeHandle.aria": "入力欄の高さを調整",

  // フィード読み込み中スケルトン（FeedSkeleton）。視覚は飾り、読み上げ向け status のみ文言。
  "feed.skeleton.loading.sr": "読み込み中…",
} as const;

/** 全文言キーの union（ja を単一ソースに型を導出する）。 */
export type MessageKey = keyof typeof ja;
