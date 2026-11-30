/**
 * 不重複洗牌袋（Shuffle Bag）抽樣器
 * - 每個袋子以鍵值（例如槽位 key 或畫風子池組合鍵）獨立維護 Fisher-Yates 洗牌佇列。
 * - 每次從袋尾彈出一筆，避免連抽一直重複同一詞。
 * - 袋子抽空時自動重洗，且若候選池大於 1 筆，會避免新袋第一張剛好等於上一輪最後一張。
 */
export class ShuffleBagManager {
  private bags = new Map<string, string[]>();
  private lastPicked = new Map<string, string>();

  /**
   * 從指定 bagKey 的洗牌袋中抽出一筆候選項目。
   * @param bagKey 袋子識別鍵
   * @param candidates 候選項目陣列（可為任意物件，需提供 getId 取得唯一字串鍵）
   * @param getId 取得該項目的唯一識別字串（例如詞條 zh 文字）
   * @param excludeId 可選：額外排除的目前顯示項目 ID（避免抽到同一個）
   */
  public draw<T>(
    bagKey: string,
    candidates: T[],
    getId: (item: T) => string,
    excludeId?: string
  ): T | undefined {
    if (!candidates || candidates.length === 0) return undefined;
    if (candidates.length === 1) {
      const only = candidates[0];
      this.lastPicked.set(bagKey, getId(only));
      return only;
    }

    const byId = new Map<string, T>();
    for (const item of candidates) {
      const id = getId(item);
      if (!byId.has(id)) {
        byId.set(id, item);
      }
    }

    const validIds = Array.from(byId.keys());
    if (validIds.length === 1) {
      const only = byId.get(validIds[0])!;
      this.lastPicked.set(bagKey, validIds[0]);
      return only;
    }

    // 過濾掉已從詞庫刪除的舊 ID
    let queue = (this.bags.get(bagKey) ?? []).filter((id) => byId.has(id));

    if (queue.length === 0) {
      queue = this.fisherYatesShuffle([...validIds]);
      const avoidId = excludeId ?? this.lastPicked.get(bagKey);
      // 因為是從 queue.pop() 抽出，最後一個元素是最先被抽出的
      if (avoidId && queue.length > 1 && queue[queue.length - 1] === avoidId) {
        const swapIdx = Math.floor(Math.random() * (queue.length - 1));
        const tmp = queue[queue.length - 1];
        queue[queue.length - 1] = queue[swapIdx];
        queue[swapIdx] = tmp;
      }
    }

    // 若因為外部手動切換導致下一張剛好跟目前顯示重複，先交換到袋底
    if (excludeId && queue.length > 1 && queue[queue.length - 1] === excludeId) {
      const swapIdx = Math.floor(Math.random() * (queue.length - 1));
      const tmp = queue[queue.length - 1];
      queue[queue.length - 1] = queue[swapIdx];
      queue[swapIdx] = tmp;
    }

    const pickedId = queue.pop()!;
    this.bags.set(bagKey, queue);
    this.lastPicked.set(bagKey, pickedId);

    return byId.get(pickedId);
  }

  public resetBag(bagKey: string): void {
    this.bags.delete(bagKey);
  }

  public clearAll(): void {
    this.bags.clear();
    this.lastPicked.clear();
  }

  private fisherYatesShuffle(arr: string[]): string[] {
    for (let i = arr.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = arr[i];
      arr[i] = arr[j];
      arr[j] = tmp;
    }
    return arr;
  }
}
