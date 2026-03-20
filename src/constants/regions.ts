import { HOKKAIDO_TOHOKU_PATHS } from './prefecturePaths_1';
import { KANTO_PATHS } from './prefecturePaths_2';
import { CHUBU_PATHS } from './prefecturePaths_3';
import { KINKI_PATHS } from './prefecturePaths_4';
import { CHUGOKU_SHIKOKU_PATHS } from './prefecturePaths_5';
import { KYUSHU_OKINAWA_PATHS } from './prefecturePaths_6';

export type PrefectureData = {
  name: string;
  paths?: string[]; // Array of SVG path 'd' attributes
  polygons?: string[]; // Array of SVG polygon 'points' attributes
  transform?: string;
  code: string;
};

export type RegionData = {
  name: string;
  prefectures: PrefectureData[];
};

const ALL_PATHS = {
  ...HOKKAIDO_TOHOKU_PATHS,
  ...KANTO_PATHS,
  ...CHUBU_PATHS,
  ...KINKI_PATHS,
  ...CHUGOKU_SHIKOKU_PATHS,
  ...KYUSHU_OKINAWA_PATHS,
};

const createPrefecture = (name: string, code: string): PrefectureData => {
  const pathData = ALL_PATHS[name];
  return {
    name,
    code,
    ...pathData,
  };
};

export const REGIONS: RegionData[] = [
  {
    name: '北海道・東北',
    prefectures: [
      createPrefecture('北海道', '01'),
      createPrefecture('青森県', '02'),
      createPrefecture('岩手県', '03'),
      createPrefecture('宮城県', '04'),
      createPrefecture('秋田県', '05'),
      createPrefecture('山形県', '06'),
      createPrefecture('福島県', '07'),
    ],
  },
  {
    name: '関東',
    prefectures: [
      createPrefecture('茨城県', '08'),
      createPrefecture('栃木県', '09'),
      createPrefecture('群馬県', '10'),
      createPrefecture('埼玉県', '11'),
      createPrefecture('千葉県', '12'),
      createPrefecture('東京都', '13'),
      createPrefecture('神奈川県', '14'),
    ],
  },
  {
    name: '中部',
    prefectures: [
      createPrefecture('新潟県', '15'),
      createPrefecture('富山県', '16'),
      createPrefecture('石川県', '17'),
      createPrefecture('福井県', '18'),
      createPrefecture('山梨県', '19'),
      createPrefecture('長野県', '20'),
      createPrefecture('岐阜県', '21'),
      createPrefecture('静岡県', '22'),
      createPrefecture('愛知県', '23'),
    ],
  },
  {
    name: '近畿',
    prefectures: [
      createPrefecture('三重県', '24'),
      createPrefecture('滋賀県', '25'),
      createPrefecture('京都府', '26'),
      createPrefecture('大阪府', '27'),
      createPrefecture('兵庫県', '28'),
      createPrefecture('奈良県', '29'),
      createPrefecture('和歌山県', '30'),
    ],
  },
  {
    name: '中国・四国',
    prefectures: [
      createPrefecture('鳥取県', '31'),
      createPrefecture('島根県', '32'),
      createPrefecture('岡山県', '33'),
      createPrefecture('広島県', '34'),
      createPrefecture('山口県', '35'),
      createPrefecture('徳島県', '36'),
      createPrefecture('香川県', '37'),
      createPrefecture('愛媛県', '38'),
      createPrefecture('高知県', '39'),
    ],
  },
  {
    name: '九州・沖縄',
    prefectures: [
      createPrefecture('福岡県', '40'),
      createPrefecture('佐賀県', '41'),
      createPrefecture('長崎県', '42'),
      createPrefecture('熊本県', '43'),
      createPrefecture('大分県', '44'),
      createPrefecture('宮崎県', '45'),
      createPrefecture('鹿児島県', '46'),
      createPrefecture('沖縄県', '47'),
    ],
  },
];
