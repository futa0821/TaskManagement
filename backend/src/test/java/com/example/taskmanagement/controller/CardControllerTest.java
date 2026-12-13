package com.example.taskmanagement.controller;

import static org.hamcrest.Matchers.everyItem;
import static org.hamcrest.Matchers.is;
import static org.hamcrest.Matchers.nullValue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.test.context.jdbc.Sql;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;

/**
 * カード API(読み取りと登録)のテスト。MockMvc で「HTTP の問い合わせ」を擬似的に送り、応答を確認する。
 *
 * - 事前に `docker compose up -d` で DB を起動しておく必要がある。
 * - 各テストの直前に test-data.sql を実行し、列3件・カード10枚の状態にしてから確認する。
 *   開発用 DB の中身(画面で登録したカードなど)に、結果が左右されないようにするため。
 * - @Transactional により、テストが終わると変更は取り消される(ロールバック)。
 */
@SpringBootTest
@AutoConfigureMockMvc
@Sql("/test-data.sql")
@Transactional
class CardControllerTest {

	@Autowired
	private MockMvc mockMvc;

	@Test
	void 列の一覧が表示順で取れる() throws Exception {
		mockMvc.perform(get("/api/columns"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.length()").value(3))
				.andExpect(jsonPath("$[0].name").value("未着手"))
				.andExpect(jsonPath("$[1].name").value("作業中"))
				.andExpect(jsonPath("$[2].name").value("完了"));
	}

	@Test
	void カードの一覧が列の順に取れる() throws Exception {
		mockMvc.perform(get("/api/cards"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.length()").value(10))
				// 並びは「列の表示順 → position」。先頭は未着手の1番目、最後は完了の最後
				.andExpect(jsonPath("$[0].title").value("要件定義書を見直す"))
				.andExpect(jsonPath("$[9].title").value("GitHub の運用ルールを決める"));
	}

	@Test
	void columnIdで列を絞り込める() throws Exception {
		mockMvc.perform(get("/api/cards").param("columnId", "2"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.length()").value(3))
				.andExpect(jsonPath("$[*].columnName", everyItem(is("作業中"))));
	}

	@Test
	void IDを指定して1件取れる() throws Exception {
		mockMvc.perform(get("/api/cards/1"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.id").value(1))
				.andExpect(jsonPath("$.title").value("要件定義書を見直す"))
				.andExpect(jsonPath("$.priority").value("高"));
	}

	@Test
	void 存在しないIDだと404になる() throws Exception {
		mockMvc.perform(get("/api/cards/9999"))
				.andExpect(status().isNotFound())
				.andExpect(jsonPath("$.status").value(404));
	}

	// ---- カード登録(POST) ----

	@Test
	void カードを登録すると201で返り_未着手の一番上に入る() throws Exception {
		String json = """
				{"title": "新しいタスク", "description": "説明", "priority": "高", "dueDate": "2026-12-31"}
				""";

		mockMvc.perform(post("/api/cards").contentType(MediaType.APPLICATION_JSON).content(json))
				.andExpect(status().isCreated())
				.andExpect(header().exists("Location"))
				.andExpect(jsonPath("$.id").isNumber())
				.andExpect(jsonPath("$.title").value("新しいタスク"))
				.andExpect(jsonPath("$.priority").value("高"))
				.andExpect(jsonPath("$.dueDate").value("2026-12-31"))
				.andExpect(jsonPath("$.columnName").value("未着手"))
				// テストデータの未着手の先頭は position 1。それより小さい 0 が入る
				.andExpect(jsonPath("$.position").value(0));

		// 一覧の先頭(未着手の一番上)に出てくる。全体では 10 → 11 枚になる
		mockMvc.perform(get("/api/cards"))
				.andExpect(jsonPath("$.length()").value(11))
				.andExpect(jsonPath("$[0].title").value("新しいタスク"));
	}

	@Test
	void 優先度と説明と期限を省略すると_優先度は中_ほかは空になる() throws Exception {
		mockMvc.perform(post("/api/cards").contentType(MediaType.APPLICATION_JSON)
				.content("{\"title\": \"最小の入力\"}"))
				.andExpect(status().isCreated())
				.andExpect(jsonPath("$.priority").value("中"))
				.andExpect(jsonPath("$.description").value(nullValue()))
				.andExpect(jsonPath("$.dueDate").value(nullValue()));
	}

	@Test
	void タイトルが空だと400になり_登録されない() throws Exception {
		mockMvc.perform(post("/api/cards").contentType(MediaType.APPLICATION_JSON)
				.content("{\"title\": \"   \"}"))
				.andExpect(status().isBadRequest());

		mockMvc.perform(get("/api/cards"))
				.andExpect(jsonPath("$.length()").value(10));
	}

	@Test
	void タイトルが51文字だと400になる() throws Exception {
		String json = "{\"title\": \"" + "あ".repeat(51) + "\"}";

		mockMvc.perform(post("/api/cards").contentType(MediaType.APPLICATION_JSON).content(json))
				.andExpect(status().isBadRequest());
	}

	@Test
	void 説明文が501文字だと400になる() throws Exception {
		String json = "{\"title\": \"タイトル\", \"description\": \"" + "あ".repeat(501) + "\"}";

		mockMvc.perform(post("/api/cards").contentType(MediaType.APPLICATION_JSON).content(json))
				.andExpect(status().isBadRequest());
	}

	@Test
	void 優先度が高中低以外だと400になる() throws Exception {
		mockMvc.perform(post("/api/cards").contentType(MediaType.APPLICATION_JSON)
				.content("{\"title\": \"タイトル\", \"priority\": \"最高\"}"))
				.andExpect(status().isBadRequest());
	}
}
