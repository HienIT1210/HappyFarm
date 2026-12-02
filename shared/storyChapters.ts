import { NpcId, NpcStoryState, RelicId } from './types';

export interface StoryChoiceDef {
  id: string;
  label: string;
  pointsDelta: number;
  replyText: string;
  journalSummary: string;
}

export interface StoryChapterTask {
  type: 'deliver_crop' | 'deliver_material' | 'deliver_fish' | 'deliver_dish' | 'visit_zone';
  targetId: string;
  targetCount: number;
  description: string;
}

export interface StoryChapterDef {
  chapter: 1 | 2 | 3 | 4;
  requiredHearts: 1 | 3 | 6 | 9;
  title: string;
  promptText: string;
  choices: StoryChoiceDef[];
  task?: StoryChapterTask;
  reward: {
    coins: number;
    sunDrops?: number;
    petTreats?: number;
    unlockRecipeId?: string;
    relicId?: RelicId;
  };
}

export interface RelicMeta {
  id: RelicId;
  nameVi: string;
  ownerNpcId: NpcId;
  color: string;
  description: string;
}

export const RELIC_META: Record<RelicId, RelicMeta> = {
  ancient_windmill_gear: {
    id: 'ancient_windmill_gear',
    nameVi: 'Bánh Răng Cối Xay Cổ',
    ownerNpcId: 'barnaby',
    color: '#D97706',
    description: 'Kỷ vật 60 năm tuổi của Bác Barnaby từ ngày đầu dựng cối xay gió thung lũng.',
  },
  crystal_rose_seed: {
    id: 'crystal_rose_seed',
    nameVi: 'Hạt Hồng Pha Lê',
    ownerNpcId: 'iris',
    color: '#EC4899',
    description: 'Bông hoa ủ hương bốn mùa trong nhà kính của Cô Iris.',
  },
  starlight_compass: {
    id: 'starlight_compass',
    nameVi: 'La Bàn Tinh Tú',
    ownerNpcId: 'lyra',
    color: '#6366F1',
    description: 'La bàn chỉ hướng các chòm sao cổ của nhà chiêm tinh Lyra.',
  },
  golden_ledger: {
    id: 'golden_ledger',
    nameVi: 'Sổ Giao Thương Vàng',
    ownerNpcId: 'finn',
    color: '#EAB308',
    description: 'Cuốn sổ ghi chép những tuyến buôn quý giá khắp thung lũng của Finn.',
  },
  beast_whisper_flute: {
    id: 'beast_whisper_flute',
    nameVi: 'Sáo Gọi Linh Thú',
    ownerNpcId: 'willow',
    color: '#10B981',
    description: 'Chiếc sáo trúc giúp lắng nghe cảm xúc mọi bé thú cưng từ Willow.',
  },
  master_spatula: {
    id: 'master_spatula',
    nameVi: 'Muôi Bạc Bếp Trưởng',
    ownerNpcId: 'bo_chef',
    color: '#F97316',
    description: 'Biểu tượng danh dự của Đầu Bếp Bơ tại Quảng Trường Chợ.',
  },
  obsidian_pickaxe: {
    id: 'obsidian_pickaxe',
    nameVi: 'Cúp Hắc Diện Thạch',
    ownerNpcId: 'kael_miner',
    color: '#0EA5E9',
    description: 'Kỷ vật thợ mỏ huyền thoại Ông Kael trao cho người chinh phục lòng đất.',
  },
};

export const NPC_STORY_CHAPTERS: Record<NpcId, StoryChapterDef[]> = {
  barnaby: [
    {
      chapter: 1,
      requiredHearts: 1,
      title: 'Cánh Quạt Gió Cũ Kỹ',
      promptText:
        'Bác Barnaby nhìn lên cánh cối xay gió đang kêu cót két: "Gió xuân thổi mạnh hơn rồi, mà trục gỗ nghe hơi khô. Cháu nghĩ bác nên tra dầu thảo mộc hay thay chốt gỗ sồi?"',
      choices: [
        {
          id: 'barnaby_1_a',
          label: 'Dùng chốt Gỗ Sồi mới cho bền chắc lâu dài',
          pointsDelta: 45,
          replyText: 'Ý kiến quá chuẩn! Gỗ sồi thung lũng chịu gió sương cả chục năm không xi nhê.',
          journalSummary: 'Khuyên Bác Barnaby thay chốt gỗ sồi cho cối xay gió.',
        },
        {
          id: 'barnaby_1_b',
          label: 'Tra dầu thảo mộc để giữ nguyên dấu ấn xưa',
          pointsDelta: 35,
          replyText: 'Cháu cũng trân trọng nét mộc mạc cổ điển giống bác đấy, thơm mùi gỗ ấm lắm.',
          journalSummary: 'Cùng Bác Barnaby tra dầu giữ nguyên trục gỗ cổ.',
        },
      ],
      task: {
        type: 'deliver_material',
        targetId: 'hardwood',
        targetCount: 3,
        description: 'Mang 3 Gỗ Sồi Chắc cho Bác Barnaby gia cố cối xay',
      },
      reward: { coins: 220, sunDrops: 3 },
    },
    {
      chapter: 2,
      requiredHearts: 3,
      title: 'Mẻ Bánh Mì Bình Minh',
      promptText:
        'Bác Barnaby mở nắp lò gạch thơm lừng: "Bác muốn nướng mẻ bánh tri ân cả làng vào sáng mai, nhưng chưa chọn được hương vị chính..."',
      choices: [
        {
          id: 'barnaby_2_a',
          label: 'Bánh mì Lúa Mì Mật Ong mềm ngọt truyền thống',
          pointsDelta: 50,
          replyText: 'Mùi lúa mì vừa gặt thơm nức cả quảng trường, ai nếm cũng nhớ mãi!',
          journalSummary: 'Chọn công thức bánh mì Lúa Mì truyền thống.',
        },
        {
          id: 'barnaby_2_b',
          label: 'Bánh nhân Dâu Tây tươi cho các em thú cưng thích mê',
          pointsDelta: 40,
          replyText: 'Haha, chắc chắn Willow và đám thú cưng sẽ xếp hàng đầu tiên cho xem!',
          journalSummary: 'Đề xuất bánh nhân Dâu Tây tươi cho bữa sáng làng.',
        },
      ],
      task: {
        type: 'deliver_crop',
        targetId: 'wheat',
        targetCount: 4,
        description: 'Góp 4 Lúa Mì Mật Ong cho mẻ bánh sáng',
      },
      reward: { coins: 350, petTreats: 4 },
    },
    {
      chapter: 3,
      requiredHearts: 6,
      title: 'Bức Thư Từ Thị Trấn Cũ',
      promptText:
        'Bác Barnaby mân mê phong thư ngả màu: "Hồi trẻ bác rời phố lớn về thung lũng này dựng cối xay. Đôi lúc bác tự hỏi nếu ngày ấy ở lại thì sao..."',
      choices: [
        {
          id: 'barnaby_3_a',
          label: 'Chính cối xay này đã nuôi sống và gắn kết cả thung lũng!',
          pointsDelta: 60,
          replyText: 'Nghe cháu nói bác thấy lòng ấm hẳn lên. Nơi đây chính là nhà thật sự.',
          journalSummary: 'Khẳng định giá trị thầm lặng của cối xay gió với cả làng.',
        },
        {
          id: 'barnaby_3_b',
          label: 'Hay hôm nào chúng ta mời bạn cũ từ thị trấn ghé thăm!',
          pointsDelta: 50,
          replyText: 'Ý hay lắm! Để họ thấy Happy Farm giờ rực rỡ và yên bình thế nào.',
          journalSummary: 'Gợi ý Bác Barnaby mời bạn xưa về thăm nông trại.',
        },
      ],
      task: {
        type: 'deliver_dish',
        targetId: 'pumpkin_soup',
        targetCount: 1,
        description: 'Mang 1 Súp Bí Ngô Vàng cho bữa tối ôn chuyện xưa',
      },
      reward: { coins: 520, sunDrops: 5 },
    },
    {
      chapter: 4,
      requiredHearts: 9,
      title: 'Báu Vật Cối Xay 60 Năm',
      promptText:
        'Bác Barnaby lấy ra hộp gỗ chạm khắc: "Bánh răng đồng đầu tiên bác tự tay đúc năm xưa đây. Cháu có muốn giữ nó như người kế thừa tinh thần nông trại không?"',
      choices: [
        {
          id: 'barnaby_4_a',
          label: 'Cháu sẽ trân trọng và giữ ngọn lửa nông trại luôn sáng!',
          pointsDelta: 70,
          replyText: 'Thung lũng Happy Farm thật may mắn khi có cháu đồng hành từng mùa vụ!',
          journalSummary: 'Nhận Bánh Răng Cối Xay Cổ từ Bác Barnaby.',
        },
        {
          id: 'barnaby_4_b',
          label: 'Bác cháu mình sẽ cùng viết tiếp chương mới cho thung lũng!',
          pointsDelta: 70,
          replyText: 'Đúng thế! Cứ mỗi buổi sáng cối xay quay đều, chúng ta lại bắt đầu ngày mới.',
          journalSummary: 'Hứa cùng Bác Barnaby viết tiếp câu chuyện thung lũng.',
        },
      ],
      reward: { coins: 900, sunDrops: 8, relicId: 'ancient_windmill_gear' },
    },
  ],

  iris: [
    {
      chapter: 1,
      requiredHearts: 1,
      title: 'Khóm Hoa Lạ Trong Nhà Kính',
      promptText:
        'Cô Iris đang chăm chú bên luống đất ẩm: "Cô vừa ươm một chồi hoa lạ chưa từng thấy. Theo cháu nên đặt nó gần ánh nắng cửa kính hay chỗ râm mát?"',
      choices: [
        {
          id: 'iris_1_a',
          label: 'Đặt sát cửa kính để đón nắng sớm dịu nhẹ',
          pointsDelta: 45,
          replyText: 'Tuyệt vời! Cánh lá non vừa xòe ra dưới nắng mai trông khỏe khoắn hẳn!',
          journalSummary: 'Chọn vị trí nắng sáng giúp chồi hoa Nhà Kính bén rễ.',
        },
        {
          id: 'iris_1_b',
          label: 'Che bớt bóng râm và tưới sương đều đặn',
          pointsDelta: 35,
          replyText: 'Cẩn thận như vậy chồi non sẽ không bị héo nắng trưa đâu, cảm ơn cháu!',
          journalSummary: 'Chăm sóc chồi hoa bằng độ ẩm dịu nhẹ.',
        },
      ],
      task: {
        type: 'deliver_crop',
        targetId: 'strawberry',
        targetCount: 3,
        description: 'Góp 3 Dâu Tây Ngọt làm phân ủ hương hoa',
      },
      reward: { coins: 220, petTreats: 4 },
    },
    {
      chapter: 2,
      requiredHearts: 3,
      title: 'Hương Thơm Bốn Mùa',
      promptText:
        'Cô Iris nâng lọ tinh dầu trong suốt: "Cô muốn làm một lọ hương liệu lưu giữ mùi thơm của thung lũng gửi tặng các bạn ở Quảng Trường Chợ."',
      choices: [
        {
          id: 'iris_2_a',
          label: 'Phối hương Dâu Tây và cánh hoa Anh Đào ngọt dịu',
          pointsDelta: 50,
          replyText: 'Mùi hương trong trẻo khiến ai đi ngang sạp hoa cũng phải mỉm cười!',
          journalSummary: 'Sáng tạo hương hoa Dâu Anh Đào cùng Cô Iris.',
        },
        {
          id: 'iris_2_b',
          label: 'Kết hợp thảo mộc ấm áp hợp với Bếp Lửa của Đầu Bếp Bơ',
          pointsDelta: 45,
          replyText: 'Đầu Bếp Bơ chắc chắn sẽ rất thích mùi thảo mộc dễ chịu này đấy!',
          journalSummary: 'Phối hương thảo mộc tặng Quảng Trường Chợ.',
        },
      ],
      task: {
        type: 'visit_zone',
        targetId: 'market_plaza',
        targetCount: 1,
        description: 'Ghé thăm Quảng Trường Chợ phía đông khảo sát không khí',
      },
      reward: { coins: 340, sunDrops: 3 },
    },
    {
      chapter: 3,
      requiredHearts: 6,
      title: 'Kỷ Niệm Vườn Táo Xưa',
      promptText:
        'Cô Iris ngồi dưới tán cây táo: "Ngày trước nơi này chỉ toàn cỏ dại. Phải mất năm năm trồng từng gốc táo mới có khu vườn hôm nay..."',
      choices: [
        {
          id: 'iris_3_a',
          label: 'Mỗi bông hoa nở là phần thưởng xứng đáng cho sự kiên nhẫn của cô',
          pointsDelta: 60,
          replyText: 'Cảm ơn cháu! Có người thấu hiểu như cháu, mọi nhọc nhằn đều tan biến.',
          journalSummary: 'Lắng nghe tâm sự năm năm gây dựng vườn táo của Cô Iris.',
        },
        {
          id: 'iris_3_b',
          label: 'Chúng ta hãy nhân giống thêm Bồn Hoa Bốn Mùa khắp nông trại!',
          pointsDelta: 50,
          replyText: 'Ý tưởng rực rỡ quá! Cô đã chuẩn bị sẵn đất mùn cho cháu rồi đấy.',
          journalSummary: 'Lên kế hoạch phủ sắc hoa bốn mùa khắp nông trại.',
        },
      ],
      task: {
        type: 'deliver_dish',
        targetId: 'berry_parfait',
        targetCount: 1,
        description: 'Mang 1 Parfait Dâu Sữa thưởng trà chiều cùng Cô Iris',
      },
      reward: { coins: 520, petTreats: 6 },
    },
    {
      chapter: 4,
      requiredHearts: 9,
      title: 'Bông Hồng Pha Lê Nở Rộ',
      promptText:
        'Chồi hoa ngày nào nay đã kết thành hạt pha lê hồng lấp lánh! Cô Iris mỉm cười trao nó vào tay bạn.',
      choices: [
        {
          id: 'iris_4_a',
          label: 'Nâng niu Hạt Hồng Pha Lê như lời hẹn ước giữa khu vườn',
          pointsDelta: 70,
          replyText: 'Chỉ cần tâm hồn luôn dịu dàng như nắng mai, khu vườn này sẽ nở hoa mãi mãi.',
          journalSummary: 'Nhận Hạt Hồng Pha Lê quý giá từ Cô Iris.',
        },
        {
          id: 'iris_4_b',
          label: 'Gửi tặng một phần ánh sáng của nó cho cả thung lũng!',
          pointsDelta: 70,
          replyText: 'Tấm lòng rộng mở của cháu đúng là điều quý giá nhất ở Happy Farm!',
          journalSummary: 'Lan tỏa sắc hoa Pha Lê cùng Cô Iris.',
        },
      ],
      reward: { coins: 920, sunDrops: 8, relicId: 'crystal_rose_seed' },
    },
  ],

  lyra: [
    {
      chapter: 1,
      requiredHearts: 1,
      title: 'Tọa Độ Chòm Sao Thất Lạc',
      promptText:
        'Lyra chỉnh lại ống kính đồng thau: "Đêm qua mình thấy một vệt sáng lạ rơi về phía Đỉnh Đá Đông Bắc. Theo bạn đó là sao băng hay phản quang pha lê?"',
      choices: [
        {
          id: 'lyra_1_a',
          label: 'Có thể là mạch pha lê sáng từ Khu Khai Thác Đá!',
          pointsDelta: 45,
          replyText: 'Thật bất ngờ! Đá quý trong mỏ phản xạ ánh trăng cũng tạo tia sáng như vậy thật!',
          journalSummary: 'Giúp Lyra giải mã vệt sáng gần Khu Khai Thác Đá.',
        },
        {
          id: 'lyra_1_b',
          label: 'Đích thị là sao băng rơi xuống mang Giọt Nắng rồi!',
          pointsDelta: 40,
          replyText: 'Nếu vậy thì đêm nay năng lượng tinh tú ở thung lũng sẽ tăng vọt đấy!',
          journalSummary: 'Cùng Lyra ghi lại dấu vết sao băng phương đông.',
        },
      ],
      task: {
        type: 'visit_zone',
        targetId: 'quarry',
        targetCount: 1,
        description: 'Đi qua cổng Đỉnh Đá đến Khu Khai Thác Đá quan sát địa hình',
      },
      reward: { coins: 240, sunDrops: 4 },
    },
    {
      chapter: 2,
      requiredHearts: 3,
      title: 'Bí Mật Trà Sao Đêm',
      promptText:
        'Lyra lật trang sách thiên văn cổ: "Các học giả xưa hay pha cánh Sao Đêm với mật ngọt để giữ tỉnh táo khi ngắm sao. Bạn muốn thử ghi lại công thức không?"',
      choices: [
        {
          id: 'lyra_2_a',
          label: 'Tuyệt quá! Mình sẽ mang về bếp Quảng Trường nấu thử ngay',
          pointsDelta: 55,
          replyText: 'Đây là công thức bí truyền Trà Sao Đêm! Đầu Bếp Bơ sẽ thích mê khi thấy nó!',
          journalSummary: 'Mở khóa công thức Trà Sao Đêm từ sổ thiên văn của Lyra.',
        },
        {
          id: 'lyra_2_b',
          label: 'Vừa pha trà vừa ngắm bầu trời từ Đài Thiên Văn mới tuyệt!',
          pointsDelta: 45,
          replyText: 'Hẹn bạn một đêm quang mây bên Đài Thiên Văn nhé — công thức này tặng bạn đấy!',
          journalSummary: 'Học công thức Trà Sao Đêm cùng lời hẹn ngắm sao.',
        },
      ],
      task: {
        type: 'deliver_crop',
        targetId: 'starfruit',
        targetCount: 2,
        description: 'Mang 2 Dưa Sao Đêm cho Lyra nghiên cứu tinh chất sáng',
      },
      reward: { coins: 400, sunDrops: 5, unlockRecipeId: 'starlight_tea' },
    },
    {
      chapter: 3,
      requiredHearts: 6,
      title: 'Bản Đồ Bầu Trời Cổ',
      promptText:
        'Lyra trải tấm bản đồ sao lớn lên bàn gỗ: "Mỗi chòm sao đều gắn với một mùa trong thung lũng. Bạn thích bầu trời mùa nào nhất?"',
      choices: [
        {
          id: 'lyra_3_a',
          label: 'Mùa Đông với mưa sao băng lấp lánh trên tuyết trắng',
          pointsDelta: 55,
          replyText: 'Sự tĩnh lặng mùa đông luôn khiến ánh sao trở nên rực rỡ và sâu thẳm nhất.',
          journalSummary: 'Chia sẻ cảm nhận về bầu trời sao mùa Đông với Lyra.',
        },
        {
          id: 'lyra_3_b',
          label: 'Mùa Hạ đầy đom đóm hòa nhịp cùng Dải Ngân Hà',
          pointsDelta: 55,
          replyText: 'Khoảnh khắc đom đóm bay lên ngang tầm sao trời thật sự kỳ diệu phải không!',
          journalSummary: 'Cùng Lyra yêu nét đẹp đêm hạ đầy đom đóm.',
        },
      ],
      task: {
        type: 'deliver_dish',
        targetId: 'starlight_tea',
        targetCount: 1,
        description: 'Pha 1 Trà Sao Đêm mang tới Đài Thiên Văn',
      },
      reward: { coins: 580, sunDrops: 6 },
    },
    {
      chapter: 4,
      requiredHearts: 9,
      title: 'La Bàn Tinh Tú Dẫn Đường',
      promptText:
        'Lyra đặt vào tay bạn chiếc la bàn đồng phát ánh lam dịu: "Dù đi tới khu mỏ sâu hay vùng đất nào, bầu trời Happy Farm vẫn luôn dẫn lối cho bạn."',
      choices: [
        {
          id: 'lyra_4_a',
          label: 'Mình sẽ giữ La Bàn Tinh Tú như ngọn hải đăng tình bạn',
          pointsDelta: 75,
          replyText: 'Cảm ơn bạn đã luôn lắng nghe những câu chuyện về các vì sao cùng mình ♥',
          journalSummary: 'Nhận La Bàn Tinh Tú từ nhà chiêm tinh Lyra.',
        },
        {
          id: 'lyra_4_b',
          label: 'Từ nay hai đứa mình sẽ khám phá thêm nhiều bí mật bầu trời!',
          pointsDelta: 75,
          replyText: 'Chắc chắn rồi! Chuyến hành trình dưới bầu trời sao mới chỉ bắt đầu thôi!',
          journalSummary: 'Hứa cùng Lyra tiếp tục quan sát bầu trời thung lũng.',
        },
      ],
      reward: { coins: 980, sunDrops: 10, relicId: 'starlight_compass' },
    },
  ],

  finn: [
    {
      chapter: 1,
      requiredHearts: 1,
      title: 'Chuyến Hàng Qua Quảng Trường Chợ',
      promptText:
        'Finn chỉnh lại dây cương xe hàng: "Quảng Trường Chợ phía đông mới mở Quầy Thu Mua Đặc Sản +35% giá mỗi ngày! Bạn đã ghé khảo sát thử chưa?"',
      choices: [
        {
          id: 'finn_1_a',
          label: 'Mình sẽ mang nông sản và cá ngon sang ngay hôm nay!',
          pointsDelta: 45,
          replyText: 'Nhanh nhạy lắm! Nhớ xem món nào đang được treo bảng Vàng +35% giá nhé!',
          journalSummary: 'Bắt đầu giao thương tại Quầy Chợ Quảng Trường cùng Finn.',
        },
        {
          id: 'finn_1_b',
          label: 'Quảng trường đó có hợp tác cùng Đầu Bếp Bơ không?',
          pointsDelta: 40,
          replyText: 'Đúng boong! Bơ nấu món ngon từ nông sản bạn mang tới đấy!',
          journalSummary: 'Tìm hiểu mạng lưới giao thương của Finn và Đầu Bếp Bơ.',
        },
      ],
      task: {
        type: 'visit_zone',
        targetId: 'market_plaza',
        targetCount: 1,
        description: 'Đi qua Cổng Đông tới Quảng Trường Chợ',
      },
      reward: { coins: 280 },
    },
    {
      chapter: 2,
      requiredHearts: 3,
      title: 'Đơn Đặt Hàng Thị Trấn Bên',
      promptText:
        'Finn giơ tập giấy đặt hàng: "Thương đoàn thị trấn bên muốn đặt lô Cà Rốt Nắng tươi giòn để thử chất lượng đất thung lũng mình!"',
      choices: [
        {
          id: 'finn_2_a',
          label: 'Chọn những củ Cà Rốt Nắng to nhất và đóng gói thật đẹp!',
          pointsDelta: 55,
          replyText: 'Đẳng cấp thương hiệu Happy Farm là đây chứ đâu! Chắc chắn đắt hàng như tôm tươi.',
          journalSummary: 'Đảm bảo chất lượng lô Cà Rốt Nắng xuất bán.',
        },
        {
          id: 'finn_2_b',
          label: 'Gửi kèm cả ít Mồi Câu Thơm để quảng bá cá suối nữa!',
          pointsDelta: 45,
          replyText: 'Chiêu tiếp thị thông minh đấy người bạn, tôi ghi vào sổ ngay!',
          journalSummary: 'Đề xuất Finn quảng bá thêm thủy sản suối thung lũng.',
        },
      ],
      task: {
        type: 'deliver_crop',
        targetId: 'sun_carrot',
        targetCount: 4,
        description: 'Giao 4 Cà Rốt Nắng cho chuyến xe của Finn',
      },
      reward: { coins: 460, sunDrops: 3 },
    },
    {
      chapter: 3,
      requiredHearts: 6,
      title: 'Cơn Bão Trên Đèo Đá',
      promptText:
        'Finn kể giọng trầm hẳn xuống: "Mùa đông năm ngoái xe hàng bị kẹt tuyết trên đèo, may mà Ông Kael từ Khu Khai Thác Đá mang lò than ra cứu kịp..."',
      choices: [
        {
          id: 'finn_3_a',
          label: 'Vậy hôm nào mình cùng mang chút quà cảm ơn Ông Kael nhé!',
          pointsDelta: 60,
          replyText: 'Tình nghĩa như vậy mới đáng quý! Ông ấy thích Cơm Nắm Thợ Mỏ với thỏi đồng sáng lắm.',
          journalSummary: 'Nghe chuyện tình bạn vượt tuyết giữa Finn và Ông Kael.',
        },
        {
          id: 'finn_3_b',
          label: 'Thương nhân đi khắp nơi vẫn quý nhất tình người nơi đây!',
          pointsDelta: 55,
          replyText: 'Chuẩn không cần chỉnh! Happy Farm luôn là bến đỗ bình yên nhất của tôi.',
          journalSummary: 'Chia sẻ giá trị tình làng nghĩa xóm cùng Finn.',
        },
      ],
      task: {
        type: 'deliver_material',
        targetId: 'copperBar',
        targetCount: 1,
        description: 'Nung 1 Thỏi Đồng Rèn để Finn gia cố bánh xe hàng',
      },
      reward: { coins: 640, sunDrops: 4 },
    },
    {
      chapter: 4,
      requiredHearts: 9,
      title: 'Cuốn Sổ Giao Thương Vàng',
      promptText:
        'Finn mở khóa chiếc rương da nâu và lấy ra cuốn sổ bọc viền vàng: "Cầm lấy nó nhé, từ giờ bạn là đối tác danh dự số 1 của tuyến buôn Happy Farm!"',
      choices: [
        {
          id: 'finn_4_a',
          label: 'Cảm ơn Finn! Cùng nhau đưa nông sản thung lũng vươn xa!',
          pointsDelta: 75,
          replyText: 'Bắt tay hợp tác trọn đời nhé người bạn tri kỷ của tôi!',
          journalSummary: 'Nhận Sổ Giao Thương Vàng từ Thương nhân Finn.',
        },
        {
          id: 'finn_4_b',
          label: 'Mỗi chuyến xe của cậu đều mang niềm vui về cho cả làng!',
          pointsDelta: 75,
          replyText: 'Nghe câu đó mà muốn đánh xe đi vòng quanh thế giới rồi quay lại ngay đây!',
          journalSummary: 'Trở thành đối tác huyền thoại của Finn.',
        },
      ],
      reward: { coins: 1100, sunDrops: 8, relicId: 'golden_ledger' },
    },
  ],

  willow: [
    {
      chapter: 1,
      requiredHearts: 1,
      title: 'Ngôn Ngữ Của Đôi Tai Nhỏ',
      promptText:
        'Willow khẽ vuốt ve chú thú cưng bên tổ rơm: "Bạn có để ý mỗi khi thú cưng chạy theo quanh đồng, chúng hay vẫy đuôi chỉ về phía ánh sáng không?"',
      choices: [
        {
          id: 'willow_1_a',
          label: 'Chúng đang đánh hơi tìm Giọt Nắng và trứng quý giúp mình!',
          pointsDelta: 45,
          replyText: 'Chính xác! Khi tin tưởng chủ nhân, thú cưng bộc lộ bản năng hỗ trợ kỳ diệu lắm.',
          journalSummary: 'Hiểu thêm cách thú cưng hỗ trợ nông trại cùng Willow.',
        },
        {
          id: 'willow_1_b',
          label: 'Vì chúng thích được dạo chơi cùng mình mỗi ngày!',
          pointsDelta: 45,
          replyText: 'Đúng rồi! Sự gắn kết ấm áp mới là phép màu lớn nhất trong Vườn Trứng.',
          journalSummary: 'Trò chuyện về tình cảm gắn bó với thú cưng.',
        },
      ],
      task: {
        type: 'deliver_crop',
        targetId: 'wheat',
        targetCount: 3,
        description: 'Mang 3 Lúa Mì Mật Ong lót ổ rơm mới ở Đền Trứng',
      },
      reward: { coins: 220, petTreats: 5 },
    },
    {
      chapter: 2,
      requiredHearts: 3,
      title: 'Quả Trứng Lạc Bên Bờ Suối',
      promptText:
        'Willow ôm một chiếc giỏ cỏ êm: "Hôm qua mình nhặt được vỏ trứng lạ trôi từ suối về, ấm áp lạ thường. Chắc cá trong suối cũng quen mặt các bé thú cưng rồi!"',
      choices: [
        {
          id: 'willow_2_a',
          label: 'Để mình đi câu thêm cá tươi bồi bổ cho các bé thú cưng!',
          pointsDelta: 50,
          replyText: 'Mấy bé Vịt Ao với Cáo Ánh Sao nghe tới cá suối là mắt sáng rực lên luôn!',
          journalSummary: 'Giúp Willow chuẩn bị cá suối tươi cho Nhà Thú Cưng.',
        },
        {
          id: 'willow_2_b',
          label: 'Chắc chắn đó là dấu hiệu sắp có loài thú hiếm chào đời!',
          pointsDelta: 45,
          replyText: 'Mình cũng linh cảm thế! Hãy chăm chỉ ấp trứng ở tổ rơm nhé!',
          journalSummary: 'Cùng Willow chờ đón sinh linh mới tại Vườn Trứng.',
        },
      ],
      task: {
        type: 'deliver_fish',
        targetId: 'carp',
        targetCount: 1,
        description: 'Câu và mang 1 Cá Chép Vàng tới Nhà Thú Cưng',
      },
      reward: { coins: 380, petTreats: 8 },
    },
    {
      chapter: 3,
      requiredHearts: 6,
      title: 'Tiếng Hát Trong Đêm Sao Băng',
      promptText:
        'Willow ngẩng nhìn Đền Trứng Bí Ẩn: "Vào những đêm tĩnh mịch, các bé thú cưng bậc Sử Thi thường ngân nga khúc hát cổ của rừng xanh..."',
      choices: [
        {
          id: 'willow_3_a',
          label: 'Mình muốn học thổi sáo hòa nhịp cùng giai điệu ấy!',
          pointsDelta: 60,
          replyText: 'Mình sẽ chỉ bạn từng nốt nhạc nhẹ nhàng nhất để đánh thức linh thú rừng sâu.',
          journalSummary: 'Học giai điệu giao cảm với linh thú từ Willow.',
        },
        {
          id: 'willow_3_b',
          label: 'Vườn Trứng dưới ánh trăng thật sự là nơi thiêng liêng nhất',
          pointsDelta: 55,
          replyText: 'Phải đấy, mọi sinh linh nhỏ bé đều được che chở dưới mái nhà này.',
          journalSummary: 'Cùng Willow bảo vệ sự bình yên của Vườn Trứng.',
        },
      ],
      task: {
        type: 'deliver_dish',
        targetId: 'berry_parfait',
        targetCount: 1,
        description: 'Mang 1 Parfait Dâu Sữa liên hoan cùng các bé thú cưng',
      },
      reward: { coins: 540, sunDrops: 5 },
    },
    {
      chapter: 4,
      requiredHearts: 9,
      title: 'Chiếc Sáo Gọi Linh Thú',
      promptText:
        'Willow khắc xong họa tiết lá dương xỉ trên ống sáo trúc xanh biếc: "Nhận lấy chiếc sáo này nhé — từ nay mọi sinh linh trong thung lũng đều xem bạn là gia đình!"',
      choices: [
        {
          id: 'willow_4_a',
          label: 'Thổi một khúc nhạc dịu dàng gửi lời cảm ơn Willow!',
          pointsDelta: 75,
          replyText: 'Nghe kìa! Toàn bộ thú cưng quanh sân đều đang nhảy múa theo tiếng sáo của bạn đấy ♥',
          journalSummary: 'Nhận Sáo Gọi Linh Thú từ Thuần thú sư Willow.',
        },
        {
          id: 'willow_4_b',
          label: 'Mình sẽ luôn yêu thương và chăm sóc mọi chú thú cưng!',
          pointsDelta: 75,
          replyText: 'Mình chưa bao giờ nghi ngờ điều đó dù chỉ một giây!',
          journalSummary: 'Trở thành tri kỷ của Thánh địa Thú Cưng.',
        },
      ],
      reward: { coins: 960, petTreats: 12, relicId: 'beast_whisper_flute' },
    },
  ],

  bo_chef: [
    {
      chapter: 1,
      requiredHearts: 1,
      title: 'Khai Trương Bếp Lửa Quảng Trường',
      promptText:
        'Đầu Bếp Bơ lau chiếc chảo đồng sáng bóng: "Chào đầu bếp mới ghé Quảng Trường Chợ! Món đầu tiên làm nên tên tuổi nông trại theo bạn nên là gì?"',
      choices: [
        {
          id: 'bo_1_a',
          label: 'Lẩu Cá Thung Lũng đậm đà vị cá suối tươi rói!',
          pointsDelta: 50,
          replyText: 'Quá chuẩn! Nước dùng ngọt thanh từ cá tươi câu tại bến suối làm khách mê mẩn!',
          journalSummary: 'Cùng Đầu Bếp Bơ chọn Lẩu Cá làm món chủ đạo.',
        },
        {
          id: 'bo_1_b',
          label: 'Súp Bí Ngô Vàng béo ngậy ấm áp cho dân làng!',
          pointsDelta: 45,
          replyText: 'Tuyệt đỉnh! Một bát súp vàng ươm là đủ xua tan mệt nhọc cả ngày!',
          journalSummary: 'Đề xuất Súp Bí Ngô Vàng cho thực đơn Quảng Trường.',
        },
      ],
      task: {
        type: 'deliver_fish',
        targetId: 'carp',
        targetCount: 1,
        description: 'Mang 1 Cá Chép Vàng tươi cho Đầu Bếp Bơ thử lửa bếp mới',
      },
      reward: { coins: 260, sunDrops: 3 },
    },
    {
      chapter: 2,
      requiredHearts: 3,
      title: 'Bữa Cơm Cho Người Đào Mỏ',
      promptText:
        'Đầu Bếp Bơ ghi chép công thức mới: "Ông Kael dưới khu đá làm việc vất vả quá, ăn bánh ngọt không đủ no! Tôi vừa nghĩ ra món Cơm Nắm Thợ Mỏ siêu hồi lực."',
      choices: [
        {
          id: 'bo_2_a',
          label: 'Cho mình học ngay công thức Cơm Nắm Thợ Mỏ nhé!',
          pointsDelta: 55,
          replyText: 'Chốt đơn! Công thức Cơm Nắm Thợ Mỏ (+110 Thể lực) giờ đã có trong Bếp Quảng Trường của bạn!',
          journalSummary: 'Mở khóa công thức Cơm Nắm Thợ Mỏ từ Đầu Bếp Bơ.',
        },
        {
          id: 'bo_2_b',
          label: 'Nhất định phải mang một phần nóng hổi sang Khu Khai Thác Đá!',
          pointsDelta: 50,
          replyText: 'Bạn chu đáo quá! Hãy nấu một phần rồi gửi Ông Kael thưởng thức nhé!',
          journalSummary: 'Nhận công thức Cơm Nắm Thợ Mỏ để tiếp sức cho Ông Kael.',
        },
      ],
      task: {
        type: 'deliver_crop',
        targetId: 'sun_carrot',
        targetCount: 3,
        description: 'Góp 3 Cà Rốt Nắng cho thực đơn tiếp sức thợ mỏ',
      },
      reward: { coins: 420, petTreats: 4, unlockRecipeId: 'miner_bento' },
    },
    {
      chapter: 3,
      requiredHearts: 6,
      title: 'Cuộc Thi Mỹ Vị Mùa Lễ Hội',
      promptText:
        'Đầu Bếp Bơ hồi hộp trước bếp than rực hồng: "Tuần này ban giám khảo thị trấn sẽ chấm món đặc sản quảng trường. Cần một đĩa ăn vừa ngon mắt vừa mang linh hồn thung lũng!"',
      choices: [
        {
          id: 'bo_3_a',
          label: 'Phục vụ Lẩu Cá Thung Lũng nghi ngút khói ngay tại bàn!',
          pointsDelta: 60,
          replyText: 'Mùi thơm bốc lên làm ban giám khảo phải xin thêm bát thứ hai luôn đấy!',
          journalSummary: 'Giúp Đầu Bếp Bơ tỏa sáng với món Lẩu Cá Thung Lũng.',
        },
        {
          id: 'bo_3_b',
          label: 'Kết hợp Súp Bí Ngô Vàng cùng bánh mì nướng của Bác Barnaby!',
          pointsDelta: 60,
          replyText: 'Sự kết hợp giữa nông trại và quảng trường chợ đạt điểm 10 tròn trĩnh!',
          journalSummary: 'Tạo combo Súp Bí Ngô & Bánh mì chinh phục giám khảo.',
        },
      ],
      task: {
        type: 'deliver_dish',
        targetId: 'fish_stew',
        targetCount: 1,
        description: 'Nấu 1 Lẩu Cá Thung Lũng trình diễn cho ban giám khảo',
      },
      reward: { coins: 650, sunDrops: 5 },
    },
    {
      chapter: 4,
      requiredHearts: 9,
      title: 'Muôi Bạc Bếp Trưởng',
      promptText:
        'Đầu Bếp Bơ trao tận tay bạn chiếc muôi bạc chạm hoa văn lúa mì: "Nấu ăn ngon nhất không phải vì kỹ thuật cầu kỳ, mà vì nguyên liệu do chính tay người trân trọng trồng nên!"',
      choices: [
        {
          id: 'bo_4_a',
          label: 'Căn bếp của Bơ mãi là trái tim ấm áp của Quảng Trường Chợ!',
          pointsDelta: 75,
          replyText: 'Haha! Lúc nào đói bụng cứ ghé bếp tôi nhé, luôn có suất ngon nhất dành cho bạn!',
          journalSummary: 'Nhận Muôi Bạc Bếp Trưởng từ Đầu Bếp Bơ.',
        },
        {
          id: 'bo_4_b',
          label: 'Chúng ta sẽ sáng tạo thêm nhiều món ngon cho cả thung lũng!',
          pointsDelta: 75,
          replyText: 'Chắc chắn rồi! Bếp lửa này sẽ không bao giờ tắt đâu!',
          journalSummary: 'Trở thành bạn đồng hành ẩm thực của Đầu Bếp Bơ.',
        },
      ],
      reward: { coins: 1050, sunDrops: 8, relicId: 'master_spatula' },
    },
  ],

  kael_miner: [
    {
      chapter: 1,
      requiredHearts: 1,
      title: 'Nhát Cuốc Đầu Trên Vách Đá',
      promptText:
        'Ông Kael gõ nhẹ cây búa lên thỏi quặng thô: "Tầng đá ngoài trời ở Khu Khai Thác Đá hồi lại mỗi ngày. Muốn rèn đồ xịn thì phải biết dùng Than Đá nung quặng ở Lò Luyện Kim!"',
      choices: [
        {
          id: 'kael_1_a',
          label: 'Cháu sẽ đập các mạch than đá và quặng đồng ngay!',
          pointsDelta: 45,
          replyText: 'Khí thế lắm! Gom đủ Quặng Đồng và Than Đá rồi bỏ thẳng vào Lò Luyện Kim phía bắc nhé.',
          journalSummary: 'Học cách khai thác đá & luyện kim từ Ông Kael.',
        },
        {
          id: 'kael_1_b',
          label: 'Đào ở Khu Khai Thác Đá khác gì với xuống Hầm Mỏ ạ?',
          pointsDelta: 40,
          replyText: 'Khu Đá ngoài trời cho gỗ, đá hoa cương, đồng và than dễ kiếm; còn Hầm Mỏ sâu mới chứa Vàng và Pha Lê!',
          journalSummary: 'Phân biệt tài nguyên Khu Đá và Hầm Mỏ sâu.',
        },
      ],
      task: {
        type: 'deliver_material',
        targetId: 'coal',
        targetCount: 2,
        description: 'Khai thác và mang 2 Than Đá Ấm cho Ông Kael nhóm lò',
      },
      reward: { coins: 260, sunDrops: 3 },
    },
    {
      chapter: 2,
      requiredHearts: 3,
      title: 'Ngọn Đuốc Trong Hầm Mỏ Tối',
      promptText:
        'Ông Kael kiểm tra chiếc đèn trên mũ sắt: "Dưới Hầm Mỏ càng xuống tầng sâu càng tối, chỉ có vùng sáng quanh ngọn đuốc dẫn đường. Đừng quên mang đồ ăn khi tìm thang xuống tầng dưới!"',
      choices: [
        {
          id: 'kael_2_a',
          label: 'Cháu sẵn sàng bước vào Hầm Mỏ săn tìm thang đi sâu!',
          pointsDelta: 55,
          replyText: 'Tốt! Hễ thấy Thang Gỗ lộ ra dưới tảng đá vỡ là bước lại gần để tụt xuống tầng sâu hơn!',
          journalSummary: 'Chuẩn bị hành trang khám phá Hầm Mỏ Pha Lê.',
        },
        {
          id: 'kael_2_b',
          label: 'Thật yên tâm khi biết buổi tối Ông cũng túc trực dưới hầm!',
          pointsDelta: 50,
          replyText: 'Haha, thợ mỏ không bao giờ để đồng đội đơn độc trong bóng tối đâu!',
          journalSummary: 'Nghe lời dặn ấm lòng từ Ông Kael trước khi xuống hầm.',
        },
      ],
      task: {
        type: 'visit_zone',
        targetId: 'mine_cavern',
        targetCount: 1,
        description: 'Bước qua Cổng Hầm Mỏ tiến vào bản đồ Hầm Mỏ 2D',
      },
      reward: { coins: 420, sunDrops: 4 },
    },
    {
      chapter: 3,
      requiredHearts: 6,
      title: 'Tiếng Vang Từ Mỏ Pha Lê Cổ',
      promptText:
        'Ông Kael đặt thỏi sắt vừa rèn vào chậu nước kêu xèo xèo: "Người xưa kể dưới tầng sâu nhất của thung lũng từng có dòng suối pha lê phát sáng tự nhiên..."',
      choices: [
        {
          id: 'kael_3_a',
          label: 'Liệu những Mảnh Pha Lê cháu đào được có thuộc về dòng suối ấy?',
          pointsDelta: 60,
          replyText: 'Chắc chắn rồi! Tinh thể ấy còn tiếp năng lượng cho cả Tượng Thú Cưng Pha Lê nữa đấy!',
          journalSummary: 'Khám phá truyền thuyết dòng suối pha lê lòng đất.',
        },
        {
          id: 'kael_3_b',
          label: 'Hãy dùng sắt luyện kim chế tạo những công trình thật đẹp trên mặt đất!',
          pointsDelta: 55,
          replyText: 'Đó mới là ý nghĩa của nghề rèn: biến đá thô thành hơi ấm cho ngôi nhà.',
          journalSummary: 'Cùng Ông Kael trân trọng giá trị nghề thợ rèn.',
        },
      ],
      task: {
        type: 'deliver_material',
        targetId: 'ironBar',
        targetCount: 1,
        description: 'Luyện 1 Thỏi Sắt Tinh tại Lò Luyện Kim Khu Đá',
      },
      reward: { coins: 680, sunDrops: 5 },
    },
    {
      chapter: 4,
      requiredHearts: 9,
      title: 'Cúp Hắc Diện Thạch Huyền Thoại',
      promptText:
        'Ông Kael mở hòm sắt nặng trịch lấy ra cây cúp ánh tím đen tuyền: "Tôi đã giữ cây cúp này suốt ba mươi năm. Giờ nó thuộc về người chinh phục vách núi và lòng đất thực thụ!"',
      choices: [
        {
          id: 'kael_4_a',
          label: 'Cháu xin nhận Cúp Hắc Diện Thạch và giữ vững tinh thần thợ mỏ!',
          pointsDelta: 75,
          replyText: 'Đá cứng mấy cũng nứt dưới ý chí bền bỉ! Chúc cháu luôn tìm thấy kho báu dưới mỗi nhát cuốc!',
          journalSummary: 'Nhận Cúp Hắc Diện Thạch huyền thoại từ Ông Kael.',
        },
        {
          id: 'kael_4_b',
          label: 'Dù tìm thấy bao nhiêu vàng bạc, tình bạn nơi vách đá vẫn quý nhất!',
          pointsDelta: 75,
          replyText: 'Nói hay lắm! Hễ rảnh lại sang uống trà nóng bên lò rèn với lão già này nhé!',
          journalSummary: 'Trở thành tri kỷ của Trưởng thợ mỏ Ông Kael.',
        },
      ],
      reward: { coins: 1150, sunDrops: 10, relicId: 'obsidian_pickaxe' },
    },
  ],
};

export function createDefaultNpcStories(): Record<NpcId, NpcStoryState> {
  return {
    barnaby: { completedChapters: [], choicesMade: {}, claimedTaskChapters: [] },
    iris: { completedChapters: [], choicesMade: {}, claimedTaskChapters: [] },
    lyra: { completedChapters: [], choicesMade: {}, claimedTaskChapters: [] },
    finn: { completedChapters: [], choicesMade: {}, claimedTaskChapters: [] },
    willow: { completedChapters: [], choicesMade: {}, claimedTaskChapters: [] },
    bo_chef: { completedChapters: [], choicesMade: {}, claimedTaskChapters: [] },
    kael_miner: { completedChapters: [], choicesMade: {}, claimedTaskChapters: [] },
  };
}
