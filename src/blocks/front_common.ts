/**
 * フォーム系ブロックのフロントエンド共通処理（jQueryベース）。
 *
 * 【重要】このファイルは view.ts から読まれる。@wordpress/element や React を
 * 値として import しないこと（訪問者にReactが配信される）。エディタ専用の
 * フックは ./useEditorFormSubmit.tsx にある。拡張子が .ts なのも JSX を
 * 書けないようにするため。
 */
import { __ } from "@wordpress/i18n";


// プロセスエリアのセット（最初に見つかった要素を取得）
const process_area = document.querySelector(
	".wp-block-itmar-design-process",
) as HTMLElement | null;

//.wp-block-itmar-contactmail-senderのマージンの計算
const element = document.querySelector(".wp-block-itmar-contactmail-sender");
// 要素が存在する場合のみ実行（エラー防止）
let contactform_top_margin = "0px";
if (element) {
	// ブラウザが計算したスタイルをすべて取得
	const computedStyle = window.getComputedStyle(element);
	// その中から margin-top を取り出す
	contactform_top_margin = computedStyle.marginTop;
}

// プログレスバーの高さ（マージンを含めた高さの計算）
let progress_height = 0;
if (process_area) {
	const observer = new ResizeObserver((entries) => {
		const el = entries[0].target as HTMLElement;
		const style = window.getComputedStyle(el);
		const marginTop = parseFloat(style.marginTop);
		const marginBottom = parseFloat(style.marginBottom);
		const height = el.offsetHeight + marginTop + marginBottom;

		if (height > 0) {
			progress_height = height;
			observer.disconnect(); // 取得できたら監視終了
		}
	});

	observer.observe(process_area);
}

export const errorMap = {
	pending_user: __('Please complete registration using the confirmation email before logging in.', 'form-send-blocks'),
	invalid_token: __(
		"The token has already been used or is invalid.",
		"form-send-blocks",
	),
	expired: __("The token has expired.", "form-send-blocks"),
	user_fail: __("User registration failed.", "form-send-blocks"),
	no_data: __("Input data missing", "form-send-blocks"),
	missing_email: __("No email address entered", "form-send-blocks"),
	invalid_mail: __("The email address format is invalid.", "form-send-blocks"),
	no_require: __("Your name and password are required.", "form-send-blocks"),
	email_exists: __("The email address is already in use.", "form-send-blocks"),
	shopify_forbidden: __(
		"Shopify refused the request. The app needs approval for protected customer data.",
		"form-send-blocks",
	),
	shopify_error: __(
		"Shopify returned an error. Please check the store settings.",
		"form-send-blocks",
	),
	shopify_network: __("Could not reach Shopify.", "form-send-blocks"),
	username_exists: __("The user ID is already in use.", "form-send-blocks"),
	not_registered: __(
		"This email address is not registered yet. Please sign up first.",
		"form-send-blocks",
	),
	save_error: __(
		"Failed to save temporary registration data.",
		"form-send-blocks",
	),
	mail_error: __(
		"The email containing the provisional registration results could not be sent.",
		"form-send-blocks",
	),
	invite_failed: __("Failed to send email.", "form-send-blocks"),
};

/* ------------------------------
Loading イメージ表示関数
引数： msg 画面に表示する文言
------------------------------ */
export function dispLoading(msg: string, target: JQuery) {
	// 引数なし（メッセージなし）を許容
	if (msg == undefined) {
		msg = "";
	}
	// 画面表示メッセージ
	let dispMsg =
		"<div class='loadingMsg'><div class='loading_icon'></div><p>" +
		msg +
		"</p></div>";
	// ローディング画像が表示されていない場合のみ出力
	if (target == undefined) {
		//ターゲット指定がないときはbodyにつける
		target = jQuery("body");
		if (target.find(".loading").length == 0) {
			target.append("<div class='loading body'>" + dispMsg + "</div>");
		}
	} else {
		if (target.find(".loading").length == 0) {
			target.append("<div class='loading'>" + dispMsg + "</div>");
		}
	}
}

/* ------------------------------
Loading イメージ削除関数
------------------------------ */
export function removeLoading(dispMsg: string, target: JQuery) {
	if (target == undefined) {
		//ターゲット指定がないときはbodyにつける
		target = jQuery("body");
	}
	target.find(".loading").fadeOut(300, function () {
		jQuery(this).remove();
		if (dispMsg != undefined && dispMsg.length > 0) {
			// 引数ありのとき
			jQuery("body").append("<div id='result_msg' >" + dispMsg + "</div>");
			jQuery("#result_msg").slideDown(300, function () {
				setTimeout(function () {
					jQuery("#result_msg").slideUp(300, function () {
						jQuery(this).remove();
					});
				}, 2000);
			});
		}
	});
}

//メール送信関数
export const sendMail_ajax = (
	send_email: string | number | string[] | undefined,
	subject_mail: string,
	message_mail: string,
	master_email: string,
	master_name: string,
	is_dataSave: boolean,
	is_retMail: boolean,
	save_post_type = "",
	address_type = "inputVal",
	// 送信先トークン（サーバーが出力したもの）。宛先・差出人はサーバーがここから決める
	mail_token = "",
) => {
	//noceの取得
	const nonce = itmar_option.nonce;

	//ajaxの送り先
	const ajaxUrl = itmar_option.ajaxUrl;

	return new Promise((resolve, reject) => {
		//Promiseを返す
		jQuery
			.ajax({
				type: "POST",
				url: ajaxUrl,
				data: {
					action: "itmar_contact_send",
					nonce: nonce,
					email: send_email,
					//userName: jQuery('input[name="userName"]').val(),
					save_post_type: save_post_type,
					subject: subject_mail,
					message: message_mail,
					reply_address: master_email,
					reply_name: master_name,
					is_dataSave: is_dataSave,
					is_retMail: is_retMail,
					address_type: address_type,
					mail_token: mail_token,
				},
			})
			.done(function (data) {
				let ret_obj = JSON.parse(data);
				resolve(ret_obj);
			})
			.fail(function (XMLHttpRequest, textStatus, errorThrown) {
				console.log(XMLHttpRequest.status);
				console.log(textStatus);

				reject(errorThrown);
			})
			.always(function () {});
	});
};

// チェックボックスの状態を評価してsubmitボタンの状態を更新する関数
export function evaluateCheckboxes($target_form: JQuery) {
	// ターゲットとなるチェックボックス群を定義
	const $checkboxes = $target_form.find(
		'input[type="checkbox"][data-is_proceed="true"]',
	);
	const $submitButton = $target_form.find(
		'button[type="submit"][data-back="none"]',
	);

	// --- A. 実際の判定ロジック ---
	const runValidation = () => {
		let allChecked = true;

		$checkboxes.each(function () {
			if (!jQuery(this).prop("checked")) {
				allChecked = false;
				return false; // ループを抜ける
			}
		});

		// ボタンの有効・無効を切り替え
		$submitButton.prop("disabled", !allChecked);
	};

	// --- B. イベントリスナーの登録 ---
	// 重複登録を避けるため、一度 off() してから on() するのが定石です
	$checkboxes.off("change.validation").on("change.validation", runValidation);

	// --- C. 初回の判定実行 ---
	runValidation();
}

//スライドのアニメーション
export const processAnimation = (
	current_fs: JQuery,
	change_fs: JQuery,
	next: boolean,
) => {
	// ① change_fs の高さを非表示のまま計測
	change_fs.css({ visibility: "hidden", display: "block" });
	const newHeight = change_fs.outerHeight() ?? 0;
	change_fs.css({ visibility: "", display: "" });

	// ② 親コンテナの高さを現在値で固定してから新しい高さへアニメーション
	const $parent = current_fs.parent();
	$parent
		.css({ height: $parent.outerHeight() ?? 0 })
		.animate({ height: newHeight }, { duration: 800, easing: "easeInBack" });

	// ③ 以降は既存処理
	change_fs.show();
	if (next) {
		change_fs.css({ position: "absolute" });
	} else {
		current_fs.css({ position: "absolute" });
	}

	let left, opacity, scale; //fieldset properties which we will animate

	current_fs.animate(
		{ opacity: 0 },
		{
			step: function (now) {
				//as the opacity of current_fs reduces to 0 - stored in "now"
				//1. scale current_fs down to 80%
				scale = next ? 1 - (1 - now) * 0.2 : 0.8 + (1 - now) * 0.2;
				//2. bring change_fs from the right(50%)
				left = next ? now * 50 + "%" : (1 - now) * 50 + "%";
				//3. increase opacity of change_fs to 1 as it moves in
				opacity = 1 - now;
				if (next) {
					current_fs.css({ transform: "scale(" + scale + ")" });
					change_fs.css({
						top: progress_height,
						left: left,
						opacity: opacity,
					});
				} else {
					current_fs.css({
						top: `calc(${progress_height}px + ${contactform_top_margin} )`,
						left: left,
					});
					change_fs.css({
						transform: "scale(" + scale + ")",
						opacity: opacity,
					});
				}
			},
			duration: 800,
			complete: function () {
				current_fs.hide();
				change_fs.css({ position: "static" });
				// ④ アニメーション完了後に高さ固定を解除（レスポンシブ対応）
				$parent.css({ height: "" });
			},
			//this comes from the custom easing plugin
			easing: "easeInBack",
		},
	);
};

//メッセージ再構築関数
export const message_rebuild = (message: string, sourceForm?: JQuery): string => {
	const matches = message.match(/\[(.*?)\]/g);
	if (matches) {
		matches.forEach((match) => {
			const key = match.slice(1, -1);
			//ブロック要素を検出し、その内容を取得
			const selector = `[name="${key}"], [data-unique_id="${key}"]`;
			const $rep_elm = sourceForm?.length ? sourceForm.find(selector) : jQuery(selector);
			if ($rep_elm.length > 0) {
				let elm_tag = $rep_elm.prop("tagName").toLowerCase();

				let rep_word: string | number | string[] = "";
				if (sourceForm?.length && $rep_elm.is(":checkbox")) {
					rep_word = $rep_elm.filter(":checked").length ? __("Yes", "form-send-blocks") : __("No", "form-send-blocks");
				} else if (elm_tag === "input" || elm_tag === "textarea") {
					//input要素かtextarea要素の場合
					rep_word = $rep_elm.val() || "";
				} else if (elm_tag === "select") {
					//select要素の場合
					let selectedTexts: string[] = [];
					$rep_elm.find("option:selected").each(function () {
						// 選択されたoptionのテキストを配列に追加
						selectedTexts.push($(this).text());
					});
					rep_word = selectedTexts.join(",");
				}
				//デザインタイトルの時
				const $titleElm = $rep_elm.filter(".wp-block-itmar-design-title");
				if ($titleElm.length > 0) {
					const titleText = $titleElm.find("h1, h2, h3, h4, h5, h6").text();

					rep_word = titleText || "";
				}

				message = message.replace(match, String(rep_word));
			}
		});
	}
	return message;
};

// 進捗表示とステップを束ねるフォームブロック
const FORM_CONTAINER =
	".wp-block-itmar-contactmail-sender, .wp-block-itmar-member-register";

/**
 * フォームに属する進捗表示の li を返す。
 * 以前はページ全体の .wp-block-itmar-design-process を拾っていたため、
 * 問い合わせと会員登録が同じページにあると互いの進捗表示を書き換えていた。
 * フォームの外に置かれた進捗表示（旧来の配置）も動くよう、見つからなければ
 * ページ内の最初の進捗表示を使う。
 */
export const findProcessItems = (from: JQuery): JQuery => {
	const container = from.closest(FORM_CONTAINER);
	const scoped = container.find(".wp-block-itmar-design-process li");
	return scoped.length > 0
		? scoped
		: jQuery(".wp-block-itmar-design-process").first().find("li");
};

//プロセスブロックの更新
export const process_change = (figure_elm: JQuery, set_flg: boolean) => {
	// 1. 同じフォーム内のステップ要素（.figure_fieldset）から、現在の要素が何番目か特定する
	const container = figure_elm.closest(FORM_CONTAINER);
	const allFieldsets =
		container.length > 0 ? container.find(".figure_fieldset") : jQuery(".figure_fieldset");
	const currentIndex = allFieldsets.index(figure_elm);

	if (currentIndex === -1) return; // 見つからない場合は終了

	// 2. 進捗ブロック内の全 li を取得
	const lis = findProcessItems(figure_elm);

	// 3. インデックスが一致する li を特定
	// 同一クラス名が複数あっても、DOMの並び順（Index）で 1対1 に紐付けます
	const targetLi = lis.eq(currentIndex);

	// 4. クラスの付け外し
	if (set_flg) {
		targetLi.addClass("ready");
	} else {
		targetLi.removeClass("ready");
	}
};

//必須項目のバリデーションチェック
export function require_check($: JQueryStatic, form: JQuery) {
	let err_flg = false; //エラーフラグをセット
	//バリデーションチェック
	form
		.find(".wp-block-itmar-design-text-ctrl, .wp-block-itmar-design-select")
		.each(function () {
			const required = $(this).data("required");
			if (required) {
				const input_elm =
					$(this).find("input, textarea").length !== 0
						? $(this).find("input, textarea")
						: undefined;
				const select_elm =
					$(this).find("select").length !== 0
						? $(this).find("select")
						: undefined;
				//セレクトが未選択かどうかの判定（単数選択・複数選択）
				const select_val = select_elm?.val();
				const select_empty = select_elm?.attr("multiple")
					? Array.isArray(select_val)
						? select_val.length === 0
						: true // 複数選択時は配列の長さをチェック
					: !select_val; // 単数選択時は値の有無をチェック
				let required_err = false;
				if (input_elm) {
					const input_val = input_elm.val();
					// 配列や数値の可能性を考慮して、文字列として評価
					required_err = String(input_val || "").length === 0;
				}
				if (select_elm) {
					// 以前は !select_flg としており、選択するとエラー・未選択だと通過する逆の判定だった
					required_err = select_empty;
				}

				if (required_err) {
					const err_msg_elm = $(
						`<div class="err_msg">${__(
							"This is a required field.",
							"form-send-blocks",
						)}</div>`,
					);
					$(this).find("> div").append(err_msg_elm);
					err_flg = true;
				} else {
					$(this).find(".err_msg").remove();
				}
			}
		});
	return err_flg;
}


//Design Titleの中味にデータ流し込むヘルパ
export const enterTitle = (
	$dateElm: JQuery<HTMLElement>,
	formatedValue: string,
) => {
	const $targetDiv = $dateElm.find("h1, h2, h3, h4, h5, h6").find("div");
	if ($targetDiv.length) {
		// テキストを流し込む
		$targetDiv.text(formatedValue);
	}
};


//表示している言語（URL → Cookie → 既定）。block-collections の currentViewLang と同じ決め方
export const viewLang = (): string =>
	document.documentElement.dataset.itmarLang ||
	decodeURIComponent(
		(document.cookie.match(/(?:^|; )itmar_lang=([^;]*)/) || [])[1] || "",
	) ||
	"JP";

//文字列、または言語ごとの文字（{JP, EN}）から、表示している言語の文字を取り出す
export const viewText = (v: unknown): string => {
	if (v && typeof v === "object" && !Array.isArray(v)) {
		const map = v as Record<string, string>;
		return map[viewLang()] || map.JP || Object.values(map)[0] || "";
	}
	return typeof v === "string" ? v : "";
};
