// Olay seçimlerinden sonra karakterlerin anlık kısa tepkileri.
// Oyuncu seçimi yaptıktan hemen sonra kart içinde gösterilir.

const REPLIES = {
    ac_broke: [
        "Tamamdır müdürüm, servisi aradım; akşama içerisi buz gibi olur.",
        "Suları dağıttık ama terden tişörtler sırtımıza yapıştı müdürüm."
    ],
    display_unit: [
        "Müşteri kaptığı gibi kasaya koştu, teşhirde yer açıldı.",
        "Müşteri biraz söylendi ama prosedürü görünce sustu."
    ],
    pos_down: [
        "Kahve ikramı ortamı yumuşattı, sistem gelince herkes ödedi.",
        "Yarı kuyruk kapıdan döndü müdürüm, söylene söylene gittiler.",
        "Linkleri yolladık, birkaç kişi zorlandı ama çoğu ödedi."
    ],
    yearly_count: [
        "Ekip haberi duyunca gülümsedi, barkodları şevkle okutuyorlar.",
        "Ekip biraz homurdanıyor ama sayımı yetiştireceğiz müdürüm.",
        "Kahve ve sandviçler gelince moral tavan yaptı, sayım iki saatte bitti!"
    ],
    wrong_shipment: [
        "Müşteriler boş vitrine bakıp çıkıyor müdürüm.",
        "Kurye yola çıktı, akşama telefonlar vitrinde."
    ],
    till_shortage: [
        "Kayıtlara baktık, çift iade basılmış; farkı bulduk ama ekip biraz gerildi.",
        "Açığı kapattık, yarın sabah kasada kısa bir eğitim yapıyoruz."
    ],
    mall_blackout: [
        "Telefon feneriyle iki telefon sattık ama ekip karanlıktan yoruldu.",
        "Kepengi indirdik, ekip erken çıkınca teşekkür etti."
    ],
    eco_friendly_initiative: [
        "Köşe şık durdu müdürüm, gelen giden pillerini bırakıyor.",
        "Anlaşıldı müdürüm, rafı aksesuara ayırıyoruz."
    ],
    mall_service_fee: [
        "Faturayı muhasebeye geçtik Müdür Bey, yönetim memnun.",
        "Komşu mağazalarla ortak dilekçe verdik, Kemal Bey biraz bozuldu."
    ],
    deprem_tatbikati: [
        "Tüm ekip sırayla alana indi, denetimden tam not aldık Müdür Bey.",
        "Yönetim tutanak tutmadı ama gözleri üstümüzde kaldı."
    ],
    otopark_ucreti: [
        "Çocuklar çok sevindi Müdür Bey, otopark derdi kalmadı.",
        "Herkes biraz surat astı ama kurallar böyle dedim."
    ],
    kapanis_musterisi: [
        "Üç telefonu da sattık müdürüm ama ekip son servise koşa koşa yetişti.",
        "Aile anlayışla karşıladı, ekip de vaktinde çıkabildi."
    ],
    return_fiasco: [
        "Adam zil takıp oynayacaktı neredeyse müdürüm, kasa biraz sarsıldı ama.",
        "Bağırdı çağırdı ama geri adım atmadık, arkadaki müşteriler alkışlayacaktı.",
        "Yarı fiyatına razı oldu, orta yolu bulduk."
    ],
    wrong_tag: [
        "Müşteri gözlerine inanamadı, hemen fotoğraf çekip paylaştı!",
        "İptal ettik ama adam \"görüşeceğiz\" diye söylenerek çıktı.",
        "Hediye çekini görünce yumuşadı, dosyayı kapattık."
    ],
    teyze_kurulum: [
        "Teyze ellerini açıp dua etti müdürüm, akşam fotoğrafını bile gösterdi.",
        "Randevu kartını yazdık, salı sabahı gelecek."
    ],
    vip_customer_crisis: [
        "İçeriyi boşalttık, yüklü alışveriş yaptı ama kapıdakiler söylendi.",
        "Şarkıcı önce şaşırdı ama sıraya geçti, diğer müşteriler bayıldı."
    ],
    service_backlog: [
        "Ödünç cihazları dağıttık, telefon trafiği yarı yarıya azaldı.",
        "Kasadakiler sürekli aynı açıklamayı yapıyor, müşteriler sinirli.",
        "Bölgeden hızlı dönüş geldi, servis öncelik tanıdı."
    ],
    garanti_sahte_parca: [
        "Müşteri köpürdü ama tutanağı imzaladı, bölge prosedüre sevindi.",
        "Adam şaşkınlıkla teşekkür etti, ama kasa biraz hafifledi."
    ],
    onsiparis_sirasi: [
        "Sırayı bozmadık, bekleyenler hakkını koruduğumuzu gördü.",
        "Farkı ödeyen kaptı ama sıradaki iki kişi mağazayı terk etti.",
        "Eski müşteriler çok memnun, yeni gelenler biraz bozuldu."
    ],
    sahte_sms: [
        "Tek tek bankalarını aradık, insanlar bize minnettar kaldı.",
        "Kapıya uyarıyı astık ama morali bozuk gelenler yine söyleniyor.",
        "Gizem duyuruyu paylaştı, bölge de hızlı müdahalemizi beğendi."
    ],
    kayip_cocuk: [
        "Enes çikolatayı verince çocuk hemen sustu, annesi gözleri yaşlı teşekkür etti.",
        "Güvenlik noktasına teslim ettik, prosedür temiz işledi."
    ],
    crypto_miners: [
        "Kasa bir anda doldu müdürüm ama akşam gelen müşteriye laptop gösteremedik.",
        "İki tane alıp çıktılar, reyon tüm hafta dolu kaldı."
    ],
    black_friday: [
        "İzdihamda iki stant devrildi ama kasa rekor kırdı müdürüm!",
        "Şeritle düzen kurduk, ne kimse ezildi ne Batıkan Bey kızdı.",
        "Ön siparişliler rahat girdi, arkadaki kalabalık biraz karıştı."
    ],
    influencer_hype: [
        "Kulaklığı aldı, hemen canlı yayın açtı; ertesi gün gençler doluştu.",
        "Kibarca reddettim müdürüm, biraz burun kıvırdı."
    ],
    competitor_sale: [
        "Aksesuar indirimi işe yaradı, içerisi yeniden hareketlendi!",
        "Reyon biraz sakin kaldı ama kâr marjımız bozulmadı.",
        "Kapıdaki Aura-VR kuyruğu karşı mağazayı gölgede bıraktı müdürüm!"
    ],
    online_reviews: [
        "Çekiliş sonrası yıldızlar 4,3'e fırladı müdürüm!",
        "Gece yarısına kadar tek tek yazdık, samimiyetimiz yorumlara yansıdı.",
        "Şarj standındaki mutlu müşteriler QR'dan hemen beş yıldız bastı!"
    ],
    corporate_bulk_order: [
        "30 laptopu teslim ettik müdürüm, faturayı 60 gün sonraya yazdık.",
        "Peşin kuralını bozmadık, şirket teşekkür edip ayrıldı."
    ],
    takas_kampanyasi: [
        "Kapıda kuyruk uzadı müdürüm, eski telefon yağmuruna tutulduk!",
        "Fiyatı sıkı tuttuk, gelen az oldu ama kasa kârlı kaldı."
    ],
    ikinci_el_satici: [
        "Ramazan ve polis adamı koridordan aldı, rahatladık.",
        "Adam iki gün daha kapı önünde müşteri çevirdi müdürüm."
    ],
    cekilis: [
        "Bildirimler susmuyor müdürüm, takipçimiz şimdiden patladı!",
        "Tamamdır, normal içerik takvimine devam ediyorum."
    ],
    sahte_takipci: [
        "Video yayına girdi, garip yorumlar geldi ama kimse çok kurcalamadı.",
        "Sözleşmeden iadeyi söke söke aldık müdürüm!"
    ],
    staff_romance: [
        "Vardiyaları ayırdık, kasa hızlandı ama ikisi biraz surat astı.",
        "İkisi de rahatladı ama Can ve Batıkan Bey durumu not etti."
    ],
    birthday_early: [
        "Mola odası değil resmen mağaza düğüne döndü müdürüm, iyi ki varsın!",
        "Pasta 10 dakikada bitti ama ekip akşam mesaiye döndü."
    ],
    fake_banknote: [
        "Çok üzgünüm müdürüm, bundan sonra her banknotu ışığa tutacağım.",
        "Çok sağ ol müdürüm, bir daha gözümden kaçmaz!"
    ],
    teahouse_clash: [
        "Aferin müdür, sözünün eriymişsin. Kapının önü tertemiz oldu.",
        "Öyle olsun bakalım müdür, bunun devamı gelir!"
    ],
    salary_raise_request: [
        "Resmi yazıyı yolladık, ekip umutlandı ama Batıkan Bey kaşlarını çattı.",
        "Ekip sessizce dağıldı müdürüm, moral bayağı düştü.",
        "Prim havuzunu duyunca herkes satışa asılmaya başladı."
    ],
    sick_leave_wave: [
        "Kalanlar iki kişilik çalıştı, akşam bacakları tutmuyordu.",
        "Bölgeden iki destek geldi, hafta sonunu kazasız atlattık."
    ],
    staff_poaching: [
        "Eyvallah müdürüm, beni tuttuğuna pişman olmayacaksın!",
        "Kadro yazısı gitti, Batıkan Bey biraz terledi ama ben kaldım.",
        "Peki müdürüm... Eşyalarımı topluyorum, kendine iyi bak."
    ],
    gizem_brand_deal: [
        "Süpersin müdürüm, yepyeni seriler çekmeye başlıyorum!",
        "Anladım müdürüm... Her şey için teşekkürler, yollarımız elbet kesişir."
    ],
    competitor_spy: [
        "Güvenlik elemanını kapıya kadar çıkardı, çocuklar pek sevindi.",
        "Çocuk kahveyi görünce kıpkırmızı oldu, bir daha uğramaz."
    ],
    staff_audit_bonus: [
        "Herkes jilet gibi hazır, müşteriler bile şaşırdı bu kibarlığa.",
        "Ekip rahatladı ama gizli müşteri not aldıysa bilemeyiz."
    ],
    bayram_mesaisi: [
        "Kuradan çıkanlar biraz buruldu ama kimse itiraz edemedi.",
        "Çift mesaiyi duyan üç kişi hemen el kaldırdı!",
        "Senin bu fedakârlığını ekip unutmayacak müdürüm!"
    ],
    stajyer: [
        "Semih yanına aldı, çocuk pür dikkat dinliyor müdürüm.",
        "Depoda kolileri diziyor, hiç sesi çıkmıyor ama pek hevesliydi."
    ],
    iftar: [
        "Akşam pidelerle masayı kurduk, ekip aile gibi hissetti.",
        "Vardiyalar kaydı, herkes rahatça orucunu açtı."
    ],
    district_manager: [
        "Gece sabahladık ama mağaza ayna gibi parlıyor müdürüm.",
        "Sabah Batıkan Bey parmağını rafa sürttü, kaşları çatıldı.",
        "Akşam yemeğinde keyfi yerindeydi, sabah 10 dakikada çıktı."
    ],
    gift_vouchers: [
        "Çekleri sadık müşterilere verdik, iki katı ciroyla döndüler.",
        "Ekip bayram etti ama ay sonu raporunda bunu açıklamam gerekecek."
    ],
    ceo_visit: [
        "Reyonları 5 dakikada düzelttik, genel müdür mağazaya hayran kaldı!",
        "Doğal halimizle gezdirdik, samimi buldu ama birkaç not aldı.",
        "Genel müdür seni sorunca biraz bozuldu müdürüm..."
    ],
    mandatory_training: [
        "Sırayla eğitimler bitti, karnemiz tertemiz.",
        "Müşteriyi kaçırmadık ama Batıkan Bey kırmızı uyarıyı gördü."
    ],
    stolen_headphones: [
        "Yakaladık Müdür Bey! Çocuklar nefes nefese ama kulaklık kurtuldu.",
        "Polis kayıtları aldı, ekip yorulmadı ama ürün şimdilik gitti.",
        "iCam yüz kaydı anında güvenliğe düştü, kapıdan çıkamadan yakalandı!"
    ],
    night_robbery: [
        "Tutanak bölgeye gitti, sigorta eksperini bekliyoruz.",
        "Camı sabaha kadar taktırdık, bölge hiç duymadı ama kasa eridi.",
        "Bugün kepenk kapalı sayım yaptık, eksikler netleşti."
    ],
    anne_ilk_arama: [
        "Aferin benim dürüst oğluma! Pazar sarma yapıyorum, geç kalma.",
        "Tamam canım, teyzeni gönderiyorum. Sen de ne zaman boşsan ara."
    ],
    anne_magazada: [
        "Börekler mola odasında kapışıldı müdürüm, annen ekibin gözbebeği!",
        "Annen biraz bozulup çantasını aldı, akşam telefon bekler."
    ],
    anne_teyze_telefonu: [
        "Fırat yarım saatte halletti, teyzen bütün mahalleye seni övecek!",
        "Haklısın oğlum, ne diyeyim... Saadet teyzene bir şey uydururum."
    ],
    anne_pazar_yemegi: [
        "Yaşa be yavrum! Dayın da seni sorup duruyordu.",
        "İşin başından aşkın anlıyorum ama tabağın yine boş kaldı..."
    ],
    anne_baba_telefonu: [
        "Baban çocuk gibi sevindi! Allah senden razı olsun yavrum.",
        "Kural kuraldır, baban da anlar... Sağlığın yerinde olsun."
    ],
    anne_baklava: [
        "Fıstıklı baklava tepsisi iki dakikada bitti müdürüm!",
        "Sen bilirsin canım, yorulma yeter ki."
    ],
    anne_yil_sonu: [
        "Bekliyorum yavrum, çay demli. Gurur duyuyorum seninle.",
        "Kolay gelsin oğlum... Sesini duydum ya o da yeter."
    ],
    durum_ekip_dipte: [
        "Ek izin haberi istifa mektuplarını yırttırdı müdürüm.",
        "İyileştirmeyi duyunca Semih masadan dilekçesini geri aldı.",
        "Sert konuştun müdürüm, odada buz gibi hava esti."
    ],
    durum_ekip_tavanda: [
        "Vardiyalar sıkılaştı, herkes yeniden tezgâha döndü.",
        "Prim hedefini koyunca rehavet yerini tatlı bir rekabete bıraktı.",
        "Umarım haklısındır müdürüm, gözüm üstünüzde."
    ],
    durum_musteri_dipte: [
        "Sürpriz indirimi duyan içeri daldı, reyon yeniden canlandı!",
        "Ücretsiz koruyucu kuyruk oluşturdu müdürüm!",
        "Reklam desteği geldi ama Batıkan Bey bütçeyi not etti."
    ],
    durum_musteri_tavanda: [
        "Net duruş sergiledik, fırsatçılar kapıdan döndü.",
        "Politikayı tek tek anlattık, çoğu hak verdi.",
        "Beş cihazı da değiştirdik ama kasa alarm veriyor müdürüm."
    ],
    durum_bolge_dipte: [
        "Haftalık raporlar gitti, listeden çıkma sinyali aldık.",
        "Kampanya standını öne aldık, bölge beğendi.",
        "Rakamları masaya koyduk, şimdilik süre tanıdı."
    ],
    durum_bolge_tavanda: [
        "Semih iki haftalığına destek şubeye gitti, bölge bayıldı.",
        "Yedek gönderdik, Batıkan Bey yine de teşekkür etti.",
        "Ekibine sahip çıktın ama Batıkan Bey biraz buruldu."
    ],
    durum_kasa_dipte: [
        "Aksesuarları eritip tedarikçiye ilk ödemeyi yaptık.",
        "Avans yattı ama Batıkan Bey faiziyle soracağını söyledi.",
        "Vardiyalar kısıldı, kasa nefes aldı ama ekip yoruldu."
    ],
    durum_kasa_tavanda: [
        "Primleri yatırdık, ekip seni omuzlarına alacaktı müdürüm!",
        "Yeni stantlar mağazaya taze nefes getirdi.",
        "Merkez notunu aldı müdürüm, tasarrufun fazlası da dikkat çekiyor."
    ],
    campaign_black_friday_intro: [
        "Vardiya çizelgesi hazır müdürüm, büyük hafta başlıyor!",
        "İki geçici personel ayarladık, yoğunluğa hazırız."
    ],
    campaign_new_year_intro: [
        "Süslemeler parlıyor, yılbaşı hikâyeleri yayında!",
        "Tamamdır müdürüm, stokları çift kontrol ediyoruz."
    ],
    campaign_audit_intro: [
        "Denetmenler dosyaları açtı, özgüvenimiz tam.",
        "Son eksikleri geceye kadar kapattık, hazırız."
    ],
    theft_epidemic_1: [
        "Ekibi uyardık, gözler dört açıldı.",
        "Sivil ekip yarın sabah reyonların arasında."
    ],
    theft_epidemic_2a: [
        "Çanta kontrolü başladı ama kapıdaki yüzler ekşidi müdürüm.",
        "Profesyonel dedektif göreve başladı, kimse fark etmiyor."
    ],
    theft_epidemic_2b: [
        "Polisler çekildi, mağaza yeniden nefes aldı.",
        "Sabrettik müdürüm, polis çemberi daraltıyor."
    ],
    theft_epidemic_3_good: [
        "Primi alan ekip moral depoladı, çete de dağıldı.",
        "Teşekkürü ilettik, merkezden de tebrik geldi."
    ],
    theft_epidemic_3_bad: [
        "Özür metnini yayınladık, ateş biraz düştü.",
        "Açıklama yaptık ama sosyal medyada tartışma sürdü."
    ],
    theft_epidemic_3_catch: [
        "Polis teşekkürü aldı, ekip zaferi kutladı!",
        "Gizem'in videosu patladı ama bölge izinsiz paylaşıma kızdı."
    ],
    social_crisis_1: [
        "Özür yayınlandı, Enes eve gönderildi ama ekip gergin.",
        "Kayıtları indirdik müdürüm, şimdi gerçeği göreceğiz."
    ],
    social_crisis_2a: [
        "Enes geri döndü, ekip yeniden kasaların başına geçti.",
        "Tutanakları çıkardık, ortalık buz kesti."
    ],
    social_crisis_2b: [
        "Görüntüler yayınlanınca herkes Enes'ten özür diledi!",
        "Müşteriyle sessizce anlaşıldı, bölge profesyonelliğini beğendi."
    ],
    semih_depo_yakalanma: [
        "Semih'i uyardın ama koridordaki gözler bunu unutmayabilir.",
        "Tutanak bölgeye gitti, ekip fısıldaşıyor.",
        "Elif bizim ekibe geçti, bakalım nasıl bir ikili olacaklar!"
    ],
    semih_depo_followup_a: [
        "Açık sözlülüğün biraz kurtardı ama güvenim sarsıldı.",
        "Ciro önemli ama düzen daha önemli müdürüm."
    ],
    semih_depo_followup_b: [
        "Ekip başını öne eğip işine döndü.",
        "Yemekte buzlar eridi, Semih ve Fırat yeniden omuz omuza."
    ],
    semih_depo_followup_c: [
        "Primi görünce yeni video fikirleri yağmaya başladı!",
        "Tamamdır müdürüm, dengeli tempoyla devam ediyorlar."
    ],
    firat_gokhan_mining: [
        "Sunucular kapatıldı ama Fırat'la Gökhan mahcup mahcup bakıyor.",
        "Kazancın yarısı kasaya girdi ama elektrik sayacı fırıldak gibi dönüyor!"
    ],
    firat_gokhan_mining_followup_a: [
        "Otomasyon tıkır tıkır çalışıyor müdürüm, kuyruk yarıya indi!",
        "Anlaşıldı müdürüm, kodu sildim."
    ],
    firat_gokhan_mining_followup_b: [
        "Cezayı ödedik, sunucular söküldü.",
        "Çocuklar korkudan dondu ama yönetim ceza kesmekten vazgeçti."
    ],
    can_enes_altercation: [
        "Enes'in gözleri doldu müdürüm, sırtını dayayacak bir müdürü olduğunu gördü.",
        "Müşteri çekle sustu ama Enes sessizce arka odaya geçti."
    ],
    can_enes_altercation_followup_a: [
        "Teşekkür gönderisi binlerce beğeni aldı!",
        "Sessiz kaldık, fırtına olumlu iz bırakarak dindi."
    ],
    can_enes_altercation_followup_b: [
        "İzin haberiyle mola odasındaki gerilim dağıldı.",
        "Uyarıyı aldılar ama ekipte soğukluk sürüyor."
    ],
    corporate_bulk_followup: [
        "İhtarname ulaşır ulaşmaz şirket ilk taksiti yatırdı!",
        "Taksit planını kabul ettiler, hem müşteri kaldı hem para aktı.",
        "Batıkan Bey tahsilatı çözdü ama \"bir daha vadeye dikkat et\" dedi."
    ],
    wrong_tag_hakem: [
        "Hediye çekiyle uzlaştık, dosya kapandı.",
        "Hukuk savunmayı verdi, karar lehimize çıktı ama müşteri soğudu."
    ],
    huseyin_baris: [
        "Çaylar taze, simitler çıtır; tüm koridor dostluğumuzu konuşuyor.",
        "Eyvallah müdür, her zaman bir çay içmeye beklerim."
    ],
    huseyin_sikayet: [
        "Cezayı ödeyip Hüseyin Abi'nin elini sıktık, buzlar eridi.",
        "Dilekçeyi verdik ama Kemal Bey konuyu uzattığımız için söylendi."
    ],
    stajyer_yildiz: [
        "Teşvik primini alınca çocuğun gözleri parladı müdürüm!",
        "Batıkan Bey referans mailini görünce çok memnun oldu."
    ],
    gizem_rakip_video: [
        "Semih ve Enes'in samimi teknik servis videosu çok sevildi!",
        "Vitrini parlattık, müşteriler kendi gözüyle farkı gördü."
    ]
};

export function getOptionReply(event, option, optionIdx, deltas = {}) {
    if (option && option.reply) return option.reply;
    const list = event && REPLIES[event.id];
    if (list && list[optionIdx]) return list[optionIdx];

    const charName = event?.character?.name || 'Mağaza';
    const net = Object.values(deltas).reduce((s, v) => s + (v || 0), 0);
    if (charName === 'Annen') {
        return net >= 0 ? 'Anladım canım, sen işini bilirsin.' : 'Peki yavrum, dikkat et kendine.';
    }
    return net >= 0
        ? 'Tamamdır müdürüm, söylediğin gibi uyguluyoruz.'
        : 'Anlaşıldı müdürüm, biraz zorlayacak ama hallediyoruz.';
}
