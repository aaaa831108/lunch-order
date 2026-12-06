import { describe, expect, it } from 'vitest'
import { parseItems } from './parseItems'

const names = (t: string) => parseItems(t).items

describe('parseItems', () => {
  it('一行一個：空白、$、元、NT$、冒號', () => {
    expect(names('雞腿便當 100\n排骨便當 $90\n控肉飯 70元\n陽春麵 NT$50\n貢丸湯：30')).toEqual([
      { name: '雞腿便當', price: 100 },
      { name: '排骨便當', price: 90 },
      { name: '控肉飯', price: 70 },
      { name: '陽春麵', price: 50 },
      { name: '貢丸湯', price: 30 },
    ])
  })

  it('全形數字與全形錢號', () => {
    expect(names('雞腿便當　＄１２０')).toEqual([{ name: '雞腿便當', price: 120 }])
  })

  it('品名與價格黏在一起', () => {
    expect(names('雞腿便當100')).toEqual([{ name: '雞腿便當', price: 100 }])
  })

  it('同一行有兩個品項（手機原況文字常見的兩欄）', () => {
    expect(names('骰子牛 $130 清滷雞腿 $80')).toEqual([
      { name: '骰子牛', price: 130 },
      { name: '清滷雞腿', price: 80 },
    ])
  })

  it('品名裡有數字或小數點', () => {
    expect(names('鮮嫩鯛魚2.0 $190\n鮮嫩鯛魚2.0 190')).toEqual([
      { name: '鮮嫩鯛魚2.0', price: 190 },
      { name: '鮮嫩鯛魚2.0', price: 190 },
    ])
  })

  it('去掉項目符號與編號', () => {
    expect(names('- 雞腿便當 100\n• 排骨便當 90\n1. 控肉飯 70\n2、陽春麵 50')).toEqual([
      { name: '雞腿便當', price: 100 },
      { name: '排骨便當', price: 90 },
      { name: '控肉飯', price: 70 },
      { name: '陽春麵', price: 50 },
    ])
  })

  it('加量項目：+110、+$110、+110元', () => {
    expect(names('加量：牛小排 +110\n加量：松阪豬 +$80\n加量：嫩雞胸 +45元')).toEqual([
      { name: '加量：牛小排', price: 110 },
      { name: '加量：松阪豬', price: 80 },
      { name: '加量：嫩雞胸', price: 45 },
    ])
  })

  it('保留區塊前綴與括號備註', () => {
    expect(names('單點｜骰子牛 $130\n白灼中卷（限量） $240')).toEqual([
      { name: '單點｜骰子牛', price: 130 },
      { name: '白灼中卷（限量）', price: 240 },
    ])
  })

  it('Markdown 表格', () => {
    expect(names('| 品名 | 價格 |\n|---|---|\n| 雞腿便當 | 100 |\n| 排骨便當 | $90 |')).toEqual([
      { name: '雞腿便當', price: 100 },
      { name: '排骨便當', price: 90 },
    ])
  })

  it('略過沒有價格的行、電話與營業時間', () => {
    const r = parseItems('清爽水煮餐\n電話:03-5670587\n營業時間:11:00-14:00\n雞腿便當 100\n\nSous Vide Chicken Breast Bento')
    expect(r.items).toEqual([{ name: '雞腿便當', price: 100 }])
    expect(r.skipped).toEqual(['清爽水煮餐', '電話:03-5670587', '營業時間:11:00-14:00', 'Sous Vide Chicken Breast Bento'])
  })

  it('空字串', () => {
    expect(parseItems('   \n ')).toEqual({ items: [], skipped: [] })
  })
})

describe('真實菜單：無油無慮（Claude 回覆格式）', () => {
  const reply = `水煮牛小排 $300
鮮嫩鯛魚2.0 $190
水嫩雞胸（原味） $150
魚+嫩雞胸 $165
魚+嫩薑豬 $165
白灼鮮蝦 $300
套餐｜牛小排 $300
白灼中卷（限量） $240
無油嫩煎松阪豬（限量） $220
鹽烤挪威鯖魚 $210
套餐｜骰子牛 $190
烤香檸鯛魚 $190
香草烤無骨雞腿 $180
無油嫩煎雞腿 $180
川味水嫩雞胸 $160
胡麻水嫩雞胸 $160
台式招牌嫩雞胸 $150
無油煎釀豆腐豬 $150
套餐｜嫩薑里肌豬 $150
清滷雞腿 $140
四季田園餐 $130
單點｜牛小排（水煮、烤） $220
單點｜骰子牛 $130
單點｜鮮嫩鯛魚（舒肥、烤） $130
單點｜香草烤雞腿 $120
單點｜嫩薑里肌豬 $90
單點｜水嫩雞胸 $90
豆腐豬 $90
單點｜清滷雞腿 $80
蔬菜盒 $45
五穀飯 $25
紅藜飯 $25
水煮蛋 $20
加量：牛小排 $110
加量：煎雞腿 $60
加量：松阪豬 $80
加量：嫩雞胸 $45
加量：骰子牛 $65
加量：嫩薑豬 $45
加量：烤鯛魚 $65`

  it('每一行都拆成品項，沒有遺漏', () => {
    const r = parseItems(reply)
    expect(r.items).toHaveLength(reply.split('\n').length)
    expect(r.skipped).toEqual([])
  })

  it('同名品項保留區塊前綴、加號品名與加量價格正確', () => {
    const { items } = parseItems(reply)
    expect(items).toContainEqual({ name: '單點｜骰子牛', price: 130 })
    expect(items).toContainEqual({ name: '套餐｜骰子牛', price: 190 })
    expect(items).toContainEqual({ name: '魚+嫩雞胸', price: 165 })
    expect(items).toContainEqual({ name: '加量：牛小排', price: 110 })
    expect(items).toContainEqual({ name: '鮮嫩鯛魚2.0', price: 190 })
  })
})
