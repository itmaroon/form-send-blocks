import { __ } from "@wordpress/i18n";
import {
	require_check,
	dispLoading,
	removeLoading,
	processAnimation,
	evaluateCheckboxes,
} from "../front_common";
import {
	styleDataApply,
} from "itmar-block-packages/front";

import { createCustomLoginStyleCss } from "./StyleCustomLogin";
import { Attributes } from "./type";
import { initAuthModals, closeAuthModal } from "../authModal";

const createSiteUrl = (path: string, homeUrl: string): string => {
	const baseUrl = `${homeUrl.replace(/\/+$/, "")}/`;
	return new URL(path.replace(/^\/+/, ""), baseUrl).href;
};

interface ShopifyOAuthStartResponse {
	success?: boolean;
	authorization_url?: string;
	message?: string;
}

async function startShopifyCustomerAuthorization(
	shopId: string,
	clientId: string,
	userMail: string,
	callbackUri: string,
	returnUrl: string,
): Promise<void> {
	const endpoint = createSiteUrl(
		"wp-json/itmar-ec-relate/v1/customer/oauth-start",
		itmar_option.home_url,
	);
	const response = await fetch(endpoint, {
		method: "POST",
		credentials: "same-origin",
		headers: {
			"Content-Type": "application/json",
			"X-WP-Nonce": itmar_option.nonce,
		},
		body: JSON.stringify({
			shop_id: shopId,
			client_id: clientId,
			user_mail: userMail,
			callback_uri: callbackUri,
			return_url: returnUrl,
		}),
	});
	const contentType = response.headers.get("content-type") || "";
	const result = contentType.includes("application/json")
		? ((await response.json()) as ShopifyOAuthStartResponse)
		: null;
	if (!response.ok || !result?.success || !result.authorization_url) {
		throw new Error(
			result?.message || `Shopify authentication request failed (HTTP ${response.status}).`,
		);
	}
	window.location.href = result.authorization_url;
}

//保存済み属性から、React非依存のスコープ付きCSSを適用
styleDataApply<Attributes>(
	createCustomLoginStyleCss,
	".wp-block-itmar-coustom-login",
	{
		selector: ".itmar-wrap",
		target: "inner",
		classPrefix: "itmar-login-style-",
		observe: true,
	},
);

jQuery(function ($) {
	initAuthModals();
	//アニメーション関連パラメータ
	let animating = false; //flag to prevent quick multi-click glitches

	//親ブロックの取得
	const login_block = $(".wp-block-itmar-coustom-login");
	const rawAttributes = login_block.attr("data-attributes");
	if (!rawAttributes) {
		console.error("Attributes parsing failed");
		return;
	}
	// 2. オブジェクトに変換
	const attributes = JSON.parse(rawAttributes);
	const { isRemember, redirectPath, selectedSlug } = attributes;
	const configuredRedirectUrl = createSiteUrl(
		redirectPath || selectedSlug || "",
		itmar_option.home_url,
	);
	const shopifyAuthCallbackUrl = createSiteUrl(
		"shopify-auth-callback/",
		itmar_option.home_url,
	);

	//ページのセット
	let fieldset_objs = login_block.find(".figure_fieldset");

	//確認画面遷移のボタンの有効化
	let $target_form = $("#to_login_form");
	// ページ読み込み時に関数を実行
	evaluateCheckboxes($target_form);

	//カスタムログインの処理
	$("#to_login_form").on("submit", function (e: any) {
		e.preventDefault();
		//アニメーション中ならリターン
		if (animating) return false;

		//cancelの処理
		const click_key = e.originalEvent.submitter?.dataset.key;
		const back_key = e.originalEvent.submitter?.dataset.back;
		if (click_key === "cancel_key" || back_key === "back") {
			if (login_block.closest('.itmar-auth-modal').length) {
				closeAuthModal();
				return;
			}
			const params = new URLSearchParams(window.location.search);
			const redirectUrl = params.get("redirect_to");
			if (redirectUrl) {
				window.location.href = redirectUrl;
			} else {
				window.history.back();
			}
			return;
		}

		//必須のバリデーションチェック
		if (require_check($, $(this))) return;

		animating = true;

		//ローディングマークを出す
		dispLoading(__("sending...", "form-send-blocks"), $("#to_login_form"));

		//noceの取得
		const nonce = itmar_option.nonce;

		//ajaxの送り先
		const ajaxUrl = itmar_option.ajaxUrl;

		const $form = $(this);
		const formData = $form.serialize();

		$.ajax({
			url: ajaxUrl,

			type: "POST",
			data: {
				action: "itmar_custom_login",
				nonce: nonce,
				form_data: formData,
				remember: isRemember ? 1 : 0, // 数値で渡すのが確実
			},
			dataType: "json",
		})
			.done(async function (response) {
				if (response.success && response.data?.result !== 'pending_user') {
					if (login_block.closest('.itmar-auth-modal').length) {
						window.location.reload();
						return;
					}
					const urlParams = new URLSearchParams(window.location.search);

					// URLパラメータを優先し、指定がなければブロック設定から生成する
					const redirectUrl =
						urlParams.get("redirect_to") || configuredRedirectUrl;

					// Shopify 関連のパラメータ
					const shopId = urlParams.get("shop_id") || "";
					const headlessId = urlParams.get("headless_id") || "";
					const form_data: Record<string, string> = {};
					$form.serializeArray().forEach((item) => {
						form_data[item.name] = item.value;
					});
					const userMail = form_data.userID; //入力されたメールアドレス
					console.log(shopId, headlessId);

					// Shopify の認証が必要であればここで実行
					if (shopId && headlessId) {
						let $authStatus = $form.find(".itmar-shopify-auth-status");
						if (!$authStatus.length) {
							$authStatus = $("<p>", {
								class: "itmar-shopify-auth-status",
								role: "status",
								"aria-live": "polite",
								tabindex: "-1",
							});
							$form.prepend($authStatus);
						}
						$authStatus.text(
							__(
								"Login succeeded. On your first login you will be taken to Shopify's identity verification screen.",
								"form-send-blocks",
							),
						);
						try {
							// ログインCookieが反映された別リクエストで、
							// 現在のセッションに対応するREST nonceを取得する。
							const nonceResponse = await $.ajax({
								url: ajaxUrl,
								type: "POST",
								data: { action: "itmar_refresh_rest_nonce" },
								dataType: "json",
							});
							if (!nonceResponse?.success || !nonceResponse.data?.rest_nonce) {
								throw new Error(
									`REST nonce could not be refreshed (${JSON.stringify(
										nonceResponse,
									)}).`,
								);
							}
							itmar_option.nonce = nonceResponse.data.rest_nonce;

							await startShopifyCustomerAuthorization(
								shopId,
								headlessId,
								userMail,
								shopifyAuthCallbackUrl,
								redirectUrl,
							);
						} catch (error) {
							console.error("Shopify authentication could not be started.", error);
							const reason =
								error instanceof Error && error.message ? `（${error.message}）` : "";
							$authStatus
								.attr("role", "alert")
								.text(
									__(
										"Could not start Shopify's identity verification. Please try again after a while.",
										"form-send-blocks",
									) + reason,
								)
								.trigger("focus");
						}
					} else {
						// [home_url]をhomeUrlに置き換え
						let updatedHref = redirectUrl
							? redirectUrl.replace("[home_url]", itmar_option.home_url) //指定したリダイレクト先を優先
							: redirectUrl;
						window.location.href = updatedHref;
					}
				} else {
					//表示エリアに結果表示
					const thank_block = login_block.find(
						".wp-block-itmar-thanks-figure-block",
					);

					//ブロックに属性を付けてトリガー
					const thank_result = {
						status: false,
						message: response.data.message,
						error_code: response.data.result === 'pending_user' ? 'pending_user' : response.data.error_code,
						lost_password_url: response.data.lost_password_url,
					};

					thank_block
						.attr("data-click-button-id", click_key)
						.attr("data-send-result", JSON.stringify(thank_result))
						.trigger("clickButtonIdChanged", [click_key]);

					//アニメーションの実行
					processAnimation(fieldset_objs.eq(0), fieldset_objs.eq(1), true);
				}
			})
			.fail(function (xhr, status, error) {
				alert("通信エラーが発生しました：" + error);
			})
			.always(function () {
				animating = false;
				//ローディングマーク消去
				removeLoading("", $("#to_login_form"));
			});
	});
});
