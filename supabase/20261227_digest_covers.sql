-- Run once in Supabase SQL Editor for project wrrgaahfidrlszgvmegf.
-- Adds the front-page headline and lead article of each weekly digest
-- (lib/digest.ts), and fills them in for the digests written before this.
-- Idempotent: safe to re-run, and never replaces a cover that already exists.

alter table public.weekly_digests add column if not exists cover jsonb;

update public.weekly_digests as digest
set cover = seed.cover::jsonb
from (values
  ('2026-08-24', '{"article_id":"6f1fe2be-f9f0-4506-ad52-a40e6ec4f034","headline":{"vi":"OpenAI ngừng cung cấp mô hình cho Cursor sau khi SpaceX mua lại","en":"OpenAI stops supplying models to Cursor after SpaceX buys it"}}'),
  ('2026-08-31', '{"article_id":"c00643e9-0bd7-4ed4-8372-07ffc37ce64a","headline":{"vi":"GPT-6 Astra ra mắt, vượt ngưỡng an ninh mạng Critical","en":"GPT-6 Astra arrives and crosses the Critical cybersecurity threshold"}}'),
  ('2026-09-07', '{"article_id":"b60ae1b8-ff2e-4862-aacc-fd28f4a3cc11","headline":{"vi":"OpenAI ra liền Images 2.5, GPT-Live-1 và Agents API","en":"OpenAI ships Images 2.5, GPT-Live-1, and the Agents API"}}'),
  ('2026-09-14', '{"article_id":"9f7752b6-2632-4583-af14-4129e2647469","headline":{"vi":"OpenAI ra mắt Astra for Law cho ngành luật","en":"OpenAI launches Astra for Law"}}'),
  ('2026-09-21', '{"article_id":"beb395d7-ee18-4a08-9c3a-b8196e9194d2","headline":{"vi":"Sam Altman phát biểu trước Hội đồng Bảo an Liên Hợp Quốc","en":"Sam Altman addresses the UN Security Council"}}'),
  ('2026-09-28', '{"article_id":"9bcd7bf0-a66b-4b5d-9aac-2ebb95d11cec","headline":{"vi":"Gemini 4 Argon và GPT-6.1 Sol ra mắt cùng tuần","en":"Gemini 4 Argon and GPT-6.1 Sol launch in the same week"}}'),
  ('2026-10-05', '{"article_id":"d93f4109-9aea-4cb8-a792-e9a6d24aa83c","headline":{"vi":"OpenAI đưa GPT-6 và Intelligent UI đến mọi người dùng","en":"OpenAI brings GPT-6 and Intelligent UI to everyone"}}'),
  ('2026-10-12', '{"article_id":"c87873be-77d8-48a6-b4da-4e397ec8f26a","headline":{"vi":"Anthropic: AI có thể tự nhân bản mà không cần trung tâm dữ liệu","en":"Anthropic: AI may be able to self-replicate without a datacenter"}}'),
  ('2026-10-19', '{"article_id":"703ecf65-e43a-47b5-9f2f-aa5cc10681f6","headline":{"vi":"OpenAI mua lại Orchestra Bio","en":"OpenAI acquires Orchestra Bio"}}'),
  ('2026-10-26', '{"article_id":"2aec58cb-00d1-4dd6-9a46-56c8e1aca07f","headline":{"vi":"Anthropic nộp hồ sơ IPO","en":"Anthropic files for an IPO"}}'),
  ('2026-11-02', '{"article_id":"45bf9831-129b-445c-b928-ad9f0e5b7caf","headline":{"vi":"OpenAI ra mắt GPT-6 Cyber, mô hình cho an ninh mạng","en":"OpenAI launches GPT-6 Cyber, a model for cybersecurity"}}'),
  ('2026-11-09', '{"article_id":"26f73bf1-9547-4e99-b91f-047ecdb6c24f","headline":{"vi":"Anthropic ra mắt Claude Fable 5.2 và Claude Mythos 5.2","en":"Anthropic launches Claude Fable 5.2 and Claude Mythos 5.2"}}'),
  ('2026-11-16', '{"article_id":"1aa7bdbd-dbed-4535-9bf1-918aed5b6b48","headline":{"vi":"Claude giải hai bài toán mở về hố đen","en":"Claude solves two open problems about black holes"}}'),
  ('2026-11-23', '{"article_id":"97672c18-1558-478b-9d76-5db2b3d9d0fc","headline":{"vi":"Mô hình GPT-6 cho thấy khả năng thiết kế protein","en":"GPT-6 models show they can design proteins"}}'),
  ('2026-11-30', '{"article_id":"19a360d1-12af-44ef-9013-11549c6b6ec5","headline":{"vi":"OpenAI và Anthropic ra tuyên bố chung về mật mã hậu lượng tử","en":"OpenAI and Anthropic issue a joint statement on post-quantum cryptography"}}'),
  ('2026-12-07', '{"article_id":"ec9e4b4e-f1cb-43f8-9485-6254ad4b7ddd","headline":{"vi":"GPT-6.3 Astra và Gemini Helium ra mắt cùng tuần","en":"GPT-6.3 Astra and Gemini Helium launch in the same week"}}'),
  ('2026-12-14', '{"article_id":"07a764a1-c3b8-47e0-824b-1f90758d9570","headline":{"vi":"Claude Conjectures: tới 100 triệu USD cho khám phá khoa học","en":"Claude Conjectures: up to $100 million for scientific discovery"}}')
) as seed (week_start, cover)
where digest.week_start = seed.week_start::date and digest.cover is null;
