package com.example.taskmanagement.dto;

import java.time.LocalDate;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

/**
 * カード登録(POST /api/cards)で、画面から受け取るデータの形。
 * 受け取る項目だけを持つ。id・列・並び順・日時は、サーバー側で決めるので含めない。
 * 入力チェックのルールは、データ設計書 4.2 / 7 章のとおり。
 */
public record CardCreateRequest(

		@NotBlank(message = "タイトルを入力してください")
		@Size(max = 50, message = "タイトルは50文字以内で入力してください")
		String title,

		@Size(max = 500, message = "説明文は500文字以内で入力してください")
		String description,

		// 省略(null)のときは、サーバーが「中」にする。値がある場合は 高・中・低 のどれか。
		@Pattern(regexp = "高|中|低", message = "優先度は 高・中・低 のいずれかにしてください")
		String priority,

		// 期限は任意。"2026-12-31" の形の文字列を、LocalDate に変換して受け取る。
		LocalDate dueDate) {
}
