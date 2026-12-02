import {
  AnimalId,
  CookedDishId,
  CropId,
  EggType,
  NpcId,
  NpcRelationState,
  SeasonId,
  WeatherType,
  WorldZoneId,
} from './types';

export type GiftItemKey = `crop:${CropId}` | `animal:${AnimalId}` | `dish:${CookedDishId}`;

export interface NpcMilestoneReward {
  hearts: number;
  title: string;
  coins: number;
  sunDrops?: number;
  petTreats?: number;
  evolutionEssence?: number;
  eggType?: EggType;
  eggCount?: number;
}

export interface NpcZoneScheduleSlot {
  fromMinute: number;
  toMinute: number;
  zone: WorldZoneId;
  col: number;
  row: number;
}

export interface NpcConfig {
  id: NpcId;
  name: string;
  role: string;
  district: string;
  homeZone: WorldZoneId;
  homeCol: number;
  homeRow: number;
  patrolRadiusPx: number;
  schedule?: NpcZoneScheduleSlot[];
  bio: string;
  palette: {
    skin: string;
    hair: string;
    outfitPrimary: string;
    outfitAccent: string;
    hatColor: string;
    accessory:
      | 'farmer_cap'
      | 'flower_hat'
      | 'astro_beret'
      | 'merchant_feather'
      | 'forest_hood'
      | 'chef_toque'
      | 'miner_helmet';
  };
  lovedGifts: GiftItemKey[];
  likedGifts: GiftItemKey[];
  greetingsBySeason: Record<SeasonId, string[]>;
  weatherLines: Partial<Record<WeatherType, string>>;
  nightLine: string;
  milestones: NpcMilestoneReward[];
}

export const ALL_NPC_IDS: NpcId[] = [
  'barnaby',
  'iris',
  'lyra',
  'finn',
  'willow',
  'bo_chef',
  'kael_miner',
];

export const NPC_DEFINITIONS: Record<NpcId, NpcConfig> = {
  barnaby: {
    id: 'barnaby',
    name: 'Bác Barnaby',
    role: 'Lão Nông Cối Xay',
    district: 'Quảng trường Cối Xay Gió',
    homeZone: 'farm',
    homeCol: 21.5,
    homeRow: 5.5,
    patrolRadiusPx: 75,
    bio: 'Người giữ lửa cho cối xay gió cổ và lò bánh mì ấm áp của thung lũng Happy Farm.',
    palette: {
      skin: '#F5C49E',
      hair: '#D6CEC4',
      outfitPrimary: '#9C5C34',
      outfitAccent: '#E3B258',
      hatColor: '#6F4E37',
      accessory: 'farmer_cap',
    },
    lovedGifts: ['crop:golden_pumpkin', 'dish:pumpkin_soup'],
    likedGifts: ['crop:wheat', 'animal:spotted_cow', 'animal:pastel_hen'],
    greetingsBySeason: {
      spring: [
        'Sáng sớm nghe tiếng cối xay quay đều trong gió xuân thật bình yên, cháu nhỉ?',
        'Lúa mì mật ong mùa xuân lên màu vàng ươm đẹp quá, nhớ ghé lò bánh khi thu hoạch nhé!',
      ],
      summer: [
        'Trời hè nắng rực rỡ thế này, bò sữa trong chuồng đỏ uống nhiều nước lắm đấy!',
        'Mùi bánh mì nướng mới ra lò quyện với nắng hạ làm bác nhớ thời trai trẻ.',
      ],
      autumn: [
        'Mùa thu là mùa tuyệt nhất của Bí Ngô Bơ! Chỉ cần một quả là nấu được cả nồi súp thơm lừng.',
        'Lá phong rơi đầy mái cối xay, nông trại mình trông như bức tranh cổ tích vậy.',
      ],
      winter: [
        'Ngoài trời tuyết rơi lạnh giá, nhưng trong nhà gỗ lúc nào cũng có sữa nóng chờ cháu.',
        'Mùa đông nghỉ ngơi sớm chút cũng tốt, giữ sức đón mùa xuân rộn ràng nhé!',
      ],
    },
    weatherLines: {
      rainy: 'Mưa rào thế này đỡ công xách bình tưới cây rồi, đúng là lộc trời ban!',
      snowy: 'Bác vừa quét tuyết trước hiên cối xay gió xong, đi cẩn thận kẻo trơn trượt nhé.',
      meteor_night: 'Đêm nay sao băng rơi sáng cả thung lũng, bác nghe nói trứng nở rất linh nghiệm đấy!',
    },
    nightLine: 'Trăng lên cao rồi, đèn lồng đã thắp sáng dọc lối đi. Cháu nhớ ghé nhà gỗ nghỉ ngơi đúng giờ nhé.',
    milestones: [
      { hearts: 2, title: 'Bạn Hàng Xóm Tốt', coins: 220, sunDrops: 2 },
      { hearts: 5, title: 'Tri Kỷ Lò Bánh', coins: 450, eggType: 'uncommon', eggCount: 1 },
      { hearts: 8, title: 'Truyền Nhân Cối Xay', coins: 850, evolutionEssence: 3, eggType: 'rare', eggCount: 1 },
      { hearts: 10, title: 'Gia Đình Thung Lũng', coins: 1500, evolutionEssence: 5, eggType: 'legendary', eggCount: 1 },
    ],
  },
  iris: {
    id: 'iris',
    name: 'Cô Iris',
    role: 'Nghệ Nhân Hoa Viên',
    district: 'Nhà Kính & Vườn Táo',
    homeZone: 'farm',
    homeCol: 19.5,
    homeRow: 11.2,
    patrolRadiusPx: 72,
    bio: 'Người chăm sóc Nhà Kính pha lê và những khóm dâu tây ngọt lịm giữa lòng nông trại.',
    palette: {
      skin: '#FFE0C8',
      hair: '#C4684B',
      outfitPrimary: '#7C5EA6',
      outfitAccent: '#F5B5CA',
      hatColor: '#F3D299',
      accessory: 'flower_hat',
    },
    lovedGifts: ['crop:strawberry', 'dish:berry_parfait'],
    likedGifts: ['crop:starfruit', 'crop:sun_carrot', 'animal:honey_alpaca'],
    greetingsBySeason: {
      spring: [
        'Cánh hoa anh đào bay vào tận Nhà Kính luôn này! Dâu tây mùa xuân ngọt thanh nhất năm đấy.',
        'Mỗi sáng tưới nước cho luống hoa là tâm trạng cô thấy nhẹ nhõm lạ kỳ.',
      ],
      summer: [
        'Cà rốt nắng dưới ánh mặt trời mùa hạ lớn nhanh lắm, cô vừa tỉa xong mấy khóm hoa hồng!',
        'Nếu cây trồng cần tưới hàng loạt, cứ chạm vào Nhà Kính pha lê bất cứ lúc nào nhé.',
      ],
      autumn: [
        'Không khí thu dịu mát khiến hương táo chín trong vườn lan tỏa khắp lối đi.',
        'Cô đang ép hoa phong khô để làm bookmark tặng cho những ai yêu khu vườn này.',
      ],
      winter: [
        'Bên ngoài tuyết phủ trắng xóa, nhưng bên trong Nhà Kính vẫn giữ nguyên hơi ấm cho cây cối.',
        'Một giỏ dâu chín mọng giữa mùa đông luôn là điều kỳ diệu nhất!',
      ],
    },
    weatherLines: {
      rainy: 'Hạt mưa gõ nhịp lên mái kính nghe như bản nhạc êm ái vậy.',
      breeze: 'Gió nhẹ thổi hương hoa oải hương khắp quảng trường, thật dễ chịu!',
      snowy: 'Bông tuyết đậu trên mái Nhà Kính long lanh như đường kính vậy.',
    },
    nightLine: 'Đom đóm ban đêm rất thích tụ quanh vườn táo và Nhà Kính đấy, nhìn chúng lấp lánh kìa!',
    milestones: [
      { hearts: 2, title: 'Bạn Yêu Hoa', coins: 200, petTreats: 4 },
      { hearts: 5, title: 'Người Giữ Vườn', coins: 480, eggType: 'rare', eggCount: 1 },
      { hearts: 8, title: 'Bậc Thầy Thảo Mộc', coins: 900, evolutionEssence: 4, eggType: 'epic', eggCount: 1 },
      { hearts: 10, title: 'Nữ Hoàng Hoa Viên', coins: 1650, sunDrops: 10, eggType: 'legendary', eggCount: 1 },
    ],
  },
  lyra: {
    id: 'lyra',
    name: 'Lyra',
    role: 'Nhà Chiêm Tinh',
    district: 'Đài Thiên Văn & Suối Đông',
    homeZone: 'farm',
    homeCol: 30.8,
    homeRow: 20.5,
    patrolRadiusPx: 70,
    bio: 'Say mê quan sát các chòm sao và những trái Sao Đêm phát sáng bên bờ suối phía đông.',
    palette: {
      skin: '#F8D4BA',
      hair: '#4B558C',
      outfitPrimary: '#364F75',
      outfitAccent: '#F6CF5D',
      hatColor: '#2B3E63',
      accessory: 'astro_beret',
    },
    lovedGifts: ['crop:starfruit', 'dish:starlight_tea'],
    likedGifts: ['animal:honey_alpaca', 'animal:pastel_hen', 'crop:strawberry'],
    greetingsBySeason: {
      spring: [
        'Chòm sao Mùa Xuân vừa dịch chuyển qua đỉnh Đài Thiên Văn tối qua — điềm báo một vụ mùa bội thu!',
        'Nước ở Đài Phun Nước phản chiếu bầu trời trong vắt, rất hợp để ước nguyện.',
      ],
      summer: [
        'Đêm mùa hạ bầu trời quang nhất trong năm, đom đóm và sao trời hòa làm một.',
        'Bạn đã thử trồng Dưa Sao Đêm chưa? Ánh sáng của nó giống hệt tinh vân thu nhỏ!',
      ],
      autumn: [
        'Gió thu trong trẻo giúp kính thiên văn nhìn rõ cả dải Ngân Hà.',
        'Sợi len vàng của lạc đà Alpaca giữ ấm tuyệt vời trong những đêm canh sao.',
      ],
      winter: [
        'Mùa đông mang đến những cơn mưa sao băng đẹp nhất năm tại Happy Farm.',
        'Hãy ngước nhìn bầu trời sau 19:00 tối nhé, ánh sao đêm đang chờ bạn đấy.',
      ],
    },
    weatherLines: {
      meteor_night: 'Tuyệt vời quá! Đêm sao băng đang diễn ra — năng lượng Giọt Nắng đang tràn ngập không trung!',
      rainy: 'Mây mưa che khuất ống kính rồi, nhưng nghe tiếng mưa rơi bên đài thiên văn cũng rất thư giãn.',
      snowy: 'Ánh sao phản chiếu trên nền tuyết trắng tạo nên sắc xanh huyền ảo.',
    },
    nightLine: 'Đây là khung giờ mình yêu thích nhất! Đèn lồng bên cầu và ánh sao trên mặt suối đẹp đến nao lòng.',
    milestones: [
      { hearts: 2, title: 'Người Ngắm Sao', coins: 240, sunDrops: 4 },
      { hearts: 5, title: 'Bạn Đồng Hành Tinh Tú', coins: 520, sunDrops: 6, eggType: 'rare', eggCount: 1 },
      { hearts: 8, title: 'Học Giả Thiên Văn', coins: 960, evolutionEssence: 4, eggType: 'epic', eggCount: 1 },
      { hearts: 10, title: 'Sứ Giả Dải Ngân Hà', coins: 1800, sunDrops: 12, eggType: 'mythical', eggCount: 1 },
    ],
  },
  finn: {
    id: 'finn',
    name: 'Finn',
    role: 'Thương Nhân Lữ Hành',
    district: 'Xe Hàng & Quảng Trường Chợ',
    homeZone: 'farm',
    homeCol: 30.5,
    homeRow: 5.5,
    patrolRadiusPx: 72,
    schedule: [
      { fromMinute: 660, toMinute: 960, zone: 'market_plaza', col: 10.5, row: 7.5 },
    ],
    bio: 'Đánh xe hàng qua cầu gỗ và ghé Quảng Trường Chợ mỗi trưa mang theo nông sản quý hiếm.',
    palette: {
      skin: '#F2BC94',
      hair: '#6B4226',
      outfitPrimary: '#4D7C56',
      outfitAccent: '#D96B60',
      hatColor: '#3E6B47',
      accessory: 'merchant_feather',
    },
    lovedGifts: ['animal:woolly_sheep', 'crop:sun_carrot'],
    likedGifts: ['crop:golden_pumpkin', 'animal:spotted_cow', 'dish:fish_stew'],
    greetingsBySeason: {
      spring: [
        'Chào người bạn trẻ! Xe hàng mùa xuân vừa nhập thêm nhiều hạt giống thơm phức đây.',
        'Buổi trưa từ 11:00 đến 16:00 tôi hay ghé Quảng Trường Chợ phía đông xem giá nông sản lắm!',
      ],
      summer: [
        'Nắng hè rực rỡ, khách buôn từ thị trấn bên qua cổng đông hỏi thăm nông sản của bạn suốt!',
        'Cà rốt nắng tươi giòn là món bán chạy số 1 trên chuyến xe tuần này.',
      ],
      autumn: [
        'Mùa thu thu hoạch rộ, chiếc xe hàng của tôi chất đầy len cừu và bí ngô vàng!',
        'Quầy chợ Quảng Trường hôm nay thưởng thêm +35% giá thu mua cho đặc sản trong ngày đấy!',
      ],
      winter: [
        'Len cừu bông xốp và sợi vàng Alpaca giúp đoàn thương nhân vượt qua đèo tuyết mùa đông.',
        'Dù trời lạnh nhưng quầy hàng vẫn sáng đèn đón bạn bất cứ lúc nào!',
      ],
    },
    weatherLines: {
      rainy: 'Tôi đã kéo bạt đỏ che kín xe hàng rồi, nông sản vẫn khô ráo tinh tươm!',
      breeze: 'Gió thổi tung chiếc lông vũ trên mũ tôi suốt buổi sáng nay, haha!',
      snowy: 'Đường lát đá phủ tuyết trông thơ mộng thật, uống chút trà gừng cho ấm bụng nhé!',
    },
    nightLine: 'Đoàn xe đã châm đèn lồng chuẩn bị kiểm kê sổ sách cuối ngày. Cần mua bán gì cứ gọi tôi!',
    milestones: [
      { hearts: 2, title: 'Khách Quen Sạp Hàng', coins: 300 },
      { hearts: 5, title: 'Đối Tác Tin Cậy', coins: 650, eggType: 'uncommon', eggCount: 2 },
      { hearts: 8, title: 'Thương Gia Vàng', coins: 1200, evolutionEssence: 3, eggType: 'epic', eggCount: 1 },
      { hearts: 10, title: 'Huyền Thoại Giao Thương', coins: 2200, eggType: 'legendary', eggCount: 1 },
    ],
  },
  willow: {
    id: 'willow',
    name: 'Willow',
    role: 'Thuần Thú Sư',
    district: 'Nhà Thú Cưng & Vườn Trứng',
    homeZone: 'farm',
    homeCol: 7.2,
    homeRow: 6.2,
    patrolRadiusPx: 74,
    bio: 'Hiểu tiếng nói của các bé thú cưng và luôn trông chừng những chiếc tổ rơm ở Đền Trứng Bí Ẩn.',
    palette: {
      skin: '#FCE0C9',
      hair: '#7D5BA6',
      outfitPrimary: '#5F8D4E',
      outfitAccent: '#F3D299',
      hatColor: '#4B753D',
      accessory: 'forest_hood',
    },
    lovedGifts: ['animal:pastel_hen', 'crop:strawberry'],
    likedGifts: ['animal:woolly_sheep', 'crop:wheat', 'dish:berry_parfait'],
    greetingsBySeason: {
      spring: [
        'Mùa xuân các bé thú cưng năng động hẳn lên, cứ nhảy tưng tưng quanh thảm cỏ hoa anh đào!',
        'Đừng quên kiểm tra các tổ rơm ở Vườn Trứng mỗi khi từ nông trại trở về nhé.',
      ],
      summer: [
        'Nắng ấm giúp trứng ấp nhanh nở lắm, bạn thử mang theo 3 thú cưng cùng lúc chưa?',
        'Dâu tây ngọt là phần thưởng khoái khẩu của các bé Thỏ Sương và Gà Mầm đấy.',
      ],
      autumn: [
        'Lá thu rơi xào xạc khiến mấy chú Cáo Ánh Sao thích mê, cứ vẫy đuôi mãi thôi!',
        'Khi đủ cấp và Tinh Hoa Tiến Hóa, thú cưng sẽ hóa hình rực rỡ hơn nhiều.',
      ],
      winter: [
        'Tổ rơm ấp trứng giữ ấm rất tốt ngay cả trong ngày tuyết rơi, yên tâm nhé!',
        'Đám thú cưng quây quần bên đống lửa trại nhìn ấm áp biết bao.',
      ],
    },
    weatherLines: {
      rainy: 'Mấy bé Vịt Ao thích mưa rào lắm, còn mấy bé Cừu Rêu thì rúc vào hiên Nhà Thú Cưng.',
      breeze: 'Làn gió mang theo hương cỏ ba lá, thú cưng đánh hơi tìm vật phẩm giỏi hơn hẳn!',
      meteor_night: 'Các bé thú cưng bậc Sử Thi và Huyền Thoại đang ngân nga dưới ánh sao băng kìa!',
    },
    nightLine: 'Ban đêm đom đóm bay quanh Đền Trứng Bí Ẩn trông như phép màu cổ tích vậy.',
    milestones: [
      { hearts: 2, title: 'Bạn Của Thú Cưng', coins: 200, petTreats: 6 },
      { hearts: 5, title: 'Người Ấp Trứng Tận Tâm', coins: 460, evolutionEssence: 3, eggType: 'rare', eggCount: 1 },
      { hearts: 8, title: 'Người Bảo Hộ Thánh Địa', coins: 920, evolutionEssence: 5, eggType: 'epic', eggCount: 1 },
      { hearts: 10, title: 'Bậc Thầy Linh Thú', coins: 1700, petTreats: 15, eggType: 'legendary', eggCount: 1 },
    ],
  },
  bo_chef: {
    id: 'bo_chef',
    name: 'Đầu Bếp Bơ',
    role: 'Bếp Trưởng Quảng Trường Chợ',
    district: 'Quảng Trường Chợ & Bếp Lửa',
    homeZone: 'market_plaza',
    homeCol: 17.5,
    homeRow: 7.4,
    patrolRadiusPx: 62,
    bio: 'Chủ nhân chiếc bếp gang rực lửa ở Quảng Trường Chợ, luôn tìm nguyên liệu tươi ngon nhất để sáng tạo món ăn ấm lòng.',
    palette: {
      skin: '#FAD3B4',
      hair: '#4A3123',
      outfitPrimary: '#F8FAFC',
      outfitAccent: '#EA580C',
      hatColor: '#FFFFFF',
      accessory: 'chef_toque',
    },
    lovedGifts: ['dish:pumpkin_soup', 'crop:golden_pumpkin', 'dish:fish_stew'],
    likedGifts: ['crop:strawberry', 'crop:sun_carrot', 'animal:spotted_cow'],
    greetingsBySeason: {
      spring: [
        'Hương dâu tây và sữa bò mới vắt buổi sáng khiến căn bếp Quảng Trường thơm nức mũi!',
        'Mang nông sản hay cá tươi tới bếp của tôi đi, đảm bảo ra lò toàn món hồi đầy thể lực!',
      ],
      summer: [
        'Mùa hạ nắng đẹp, quầy chợ ngoài trời đông vui tấp nập từ sáng tới chiều!',
        'Nếm thử một tô Lẩu Cá nóng hổi xong là bạn đủ sức leo thêm chục tầng mỏ nữa đấy.',
      ],
      autumn: [
        'Bí ngô mùa thu mềm dẻo ngọt bùi, ninh thành Súp Bí Ngô Vàng là tuyệt phẩm của năm!',
        'Đừng quên xem bảng giá ưu đãi +35% mỗi ngày ngay trước cổng chợ nhé.',
      ],
      winter: [
        'Tuyết rơi ngoài quảng trường càng làm nồi súp trên bếp lửa thêm ấm áp.',
        'Một tách Trà Sao Đêm nóng hổi vào đêm đông giá lạnh thật không gì sánh bằng!',
      ],
    },
    weatherLines: {
      rainy: 'Trời mưa thế này khách ghé ăn lẩu cá nóng đông nghịt luôn!',
      breeze: 'Gió nhẹ đưa hương bánh nướng bay tận cổng phía tây nông trại.',
      meteor_night: 'Đêm sao băng tôi hay nấu mẻ Trà Sao Đêm đặc biệt dưới ánh trăng.',
    },
    nightLine: 'Bếp than vẫn hồng rực xuyên đêm phục vụ những người thợ mỏ vừa trở về từ hang đá!',
    milestones: [
      { hearts: 2, title: 'Phụ Bếp Nhiệt Tình', coins: 260, petTreats: 5 },
      { hearts: 5, title: 'Thực Khách Danh Dự', coins: 540, sunDrops: 5, eggType: 'rare', eggCount: 1 },
      { hearts: 8, title: 'Đầu Bếp Thung Lũng', coins: 1050, evolutionEssence: 4, eggType: 'epic', eggCount: 1 },
      { hearts: 10, title: 'Bậc Thầy Mỹ Vị', coins: 1950, sunDrops: 12, eggType: 'legendary', eggCount: 1 },
    ],
  },
  kael_miner: {
    id: 'kael_miner',
    name: 'Ông Kael',
    role: 'Trưởng Thợ Mỏ & Lò Rèn',
    district: 'Khu Khai Thác Đá & Hầm Mỏ',
    homeZone: 'quarry',
    homeCol: 17.2,
    homeRow: 7.4,
    patrolRadiusPx: 68,
    schedule: [
      { fromMinute: 1080, toMinute: 1440, zone: 'mine_cavern', col: 4.8, row: 8.5 },
    ],
    bio: 'Người thợ rèn dày dạn bên lò luyện kim vách núi, am hiểu từng mạch quặng đồng, sắt, vàng và truyền thuyết hầm mỏ cổ.',
    palette: {
      skin: '#E6B38E',
      hair: '#78716C',
      outfitPrimary: '#57534E',
      outfitAccent: '#F59E0B',
      hatColor: '#D97706',
      accessory: 'miner_helmet',
    },
    lovedGifts: ['dish:miner_bento', 'crop:sun_carrot'],
    likedGifts: ['animal:spotted_cow', 'crop:golden_pumpkin', 'dish:fish_stew'],
    greetingsBySeason: {
      spring: [
        'Khí trời mùa xuân mát mẻ, vung cuốc ở Khu Khai Thác Đá sướng tay lắm bạn trẻ ạ!',
        'Quặng đào được đừng bán vội hết, bỏ vào Lò Luyện Kim nung thành thỏi giá trị gấp mấy lần!',
      ],
      summer: [
        'Đứng cạnh lò luyện kim mùa hè hơi nóng chút, nhưng mẻ thỏi vàng mới ra lò sáng rực luôn!',
        'Thấy khối đá phát sáng xanh ở khu mỏ chưa? Đó là mạch đồng và than đá vừa hồi lại đấy.',
      ],
      autumn: [
        'Gió núi mùa thu thổi qua đường ray xe goòng nghe hào sảng thật!',
        'Có Cơm Nắm Thợ Mỏ mang theo thì cứ thẳng tiến xuống tầng sâu Hầm Mỏ Pha Lê thôi.',
      ],
      winter: [
        'Trong Hầm Mỏ lúc nào cũng ấm hơn ngoài trời tuyết, ánh đuốc soi sáng từng vách đá.',
        'Đêm xuống từ 18:00 tôi hay vào hẳn trong Hầm Mỏ để canh đèn cho mọi người.',
      ],
    },
    weatherLines: {
      rainy: 'Mưa làm đá hoa cương lộ rõ mạch khoáng lấp lánh dưới nắng chiều.',
      snowy: 'Lò luyện kim tỏa hơi ấm khắp cả sườn núi tuyết trắng!',
      meteor_night: 'Mảnh thiên thạch đêm nay giúp các mạch pha lê dưới hầm mỏ phát sáng mạnh hơn hẳn.',
    },
    nightLine: 'Đèn mũ thợ mỏ luôn bật sáng — đừng ngại bước xuống hầm mỏ tìm thang đi sâu hơn nhé!',
    milestones: [
      { hearts: 2, title: 'Người Tập Sự Lò Rèn', coins: 280, sunDrops: 3 },
      { hearts: 5, title: 'Bạn Của Đường Ray', coins: 580, evolutionEssence: 3, eggType: 'rare', eggCount: 1 },
      { hearts: 8, title: 'Bậc Thầy Luyện Kim', coins: 1100, evolutionEssence: 5, eggType: 'epic', eggCount: 1 },
      { hearts: 10, title: 'Huyền Thoại Lòng Đất', coins: 2100, sunDrops: 12, eggType: 'mythical', eggCount: 1 },
    ],
  },
};

export function getNpcCurrentPlacement(
  npcId: NpcId,
  minuteOfDay: number
): { zone: WorldZoneId; col: number; row: number } {
  const cfg = NPC_DEFINITIONS[npcId];
  if (cfg.schedule) {
    for (const slot of cfg.schedule) {
      if (minuteOfDay >= slot.fromMinute && minuteOfDay < slot.toMinute) {
        return { zone: slot.zone, col: slot.col, row: slot.row };
      }
    }
  }
  return { zone: cfg.homeZone, col: cfg.homeCol, row: cfg.homeRow };
}

export function createDefaultNpcRelations(): Record<NpcId, NpcRelationState> {
  return {
    barnaby: { points: 0, talkedToday: false, giftedToday: false, claimedMilestones: [] },
    iris: { points: 0, talkedToday: false, giftedToday: false, claimedMilestones: [] },
    lyra: { points: 0, talkedToday: false, giftedToday: false, claimedMilestones: [] },
    finn: { points: 0, talkedToday: false, giftedToday: false, claimedMilestones: [] },
    willow: { points: 0, talkedToday: false, giftedToday: false, claimedMilestones: [] },
    bo_chef: { points: 0, talkedToday: false, giftedToday: false, claimedMilestones: [] },
    kael_miner: { points: 0, talkedToday: false, giftedToday: false, claimedMilestones: [] },
  };
}

export function getNpcHearts(points: number): number {
  return Math.min(10, Math.floor(Math.max(0, points) / 100));
}

export function evaluateGiftReaction(
  npcId: NpcId,
  giftKey: GiftItemKey
): { tier: 'love' | 'like' | 'neutral'; points: number; reactionLine: string } {
  const npc = NPC_DEFINITIONS[npcId];
  if (npc.lovedGifts.includes(giftKey)) {
    return {
      tier: 'love',
      points: 120,
      reactionLine: `Ôi trời ơi! Đây đúng là món ${npc.name} thích nhất trên đời! Cảm ơn bạn rất nhiều ♥`,
    };
  }
  if (npc.likedGifts.includes(giftKey)) {
    return {
      tier: 'like',
      points: 75,
      reactionLine: `Món quà tuyệt vời lắm, đúng ý ${npc.name} rồi! Cảm ơn bạn nhé!`,
    };
  }
  return {
    tier: 'neutral',
    points: 40,
    reactionLine: `Cảm ơn tấm lòng của bạn! ${npc.name} sẽ trân trọng món quà này.`,
  };
}

export function pickNpcDialogue(
  npcId: NpcId,
  season: SeasonId,
  weather: WeatherType,
  minuteOfDay: number,
  hearts: number,
  seedHint = 0
): string {
  const npc = NPC_DEFINITIONS[npcId];
  if (weather === 'meteor_night' && npc.weatherLines.meteor_night) {
    return npc.weatherLines.meteor_night;
  }
  if (minuteOfDay >= 1140) {
    return npc.nightLine;
  }
  const weatherSpecific = npc.weatherLines[weather];
  if (weatherSpecific && seedHint % 2 === 0) {
    return weatherSpecific;
  }
  const pool = npc.greetingsBySeason[season] ?? npc.greetingsBySeason.spring;
  const baseLine = pool[Math.abs(seedHint) % pool.length];
  if (hearts >= 8) {
    return `${baseLine} (Thật vui vì chúng ta đã là tri kỷ ${hearts} tim ở Happy Farm!)`;
  }
  return baseLine;
}
