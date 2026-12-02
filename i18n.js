// Langue de l'interface : français (texte d'origine) ou thaï (traduit à l'affichage).
(function(){
let L='fr';try{L=localStorage.getItem('sc_lang')||((navigator.language||'').toLowerCase().startsWith('th')?'th':'fr')}catch(e){}
window.SC_LANG=L;document.documentElement.lang=L;
const TH={
'Biblio':'คลังภาพ','Photo':'ภาพถ่าย','Vidéo':'วิดีโอ','Ouvre une photo':'เปิดรูปภาพ','Touche « Ouvrir » pour choisir une photo':'แตะ «เปิด» เพื่อเลือกรูป',
'Ajusté':'พอดีจอ','Avant':'ก่อนแต่ง','Ouvrir':'เปิด','Auto':'อัตโนมัติ','Histo.':'ฮิสโตแกรม','Exporter':'บันทึก','+ Clips':'+ คลิป','Lecture':'เล่น','Pause':'หยุด',
'Beauté':'ความงาม','Looks':'ลุคภาพยนตร์','Montage':'ตัดต่อ','Lumière':'แสง','Couleur':'สี','Étalonnage':'เกรดสี','Courbes':'เคิร์ฟ','Effets':'เอฟเฟกต์','Détail':'รายละเอียด','Géométrie':'ครอป/หมุน','Masques IA':'มาสก์ AI',
'Filtres':'ฟิลเตอร์','Aucun':'ไม่มี','Naturel':'ธรรมชาติ','Glow':'โกลว์','Doux rosé':'ชมพูละมุน','Golden hour':'โกลเด้นอาวร์','Clean':'คลีน','Paris':'ปารีส','Vintage 70':'วินเทจ 70','Ciné':'ซีเนม่า','N&B chic':'ขาวดำชิค','Pastel':'พาสเทล','Bronzé':'ผิวแทน','Soirée':'ปาร์ตี้กลางคืน',
'Intensité':'ความเข้ม','Visage':'ใบหน้า','Peau':'ผิว','Lissage de la peau':'ผิวเนียน','Éclat du teint':'ผิวกระจ่างใส','Affiner le visage':'หน้าเรียว','Menton':'คาง','Affiner le nez':'จมูกเรียว','Agrandir les yeux':'ตาโต',
'Détails':'รายละเอียด','Yeux lumineux':'ตาสดใส','Dents blanches':'ฟันขาว','Remettre la beauté à zéro':'รีเซ็ตความงาม',
'Ouvre une photo avec un visage : il est repéré automatiquement.':'เปิดรูปที่มีใบหน้า ระบบจะหาใบหน้าให้อัตโนมัติ','Repérage du visage…':'กำลังหาใบหน้า…',
'Visage repéré ✓ — règle les curseurs ci-dessous.':'พบใบหน้าแล้ว ✓ ปรับแถบเลื่อนด้านล่างได้เลย','Aucun visage repéré sur cette photo : les réglages Visage sont sans effet (les filtres marchent).':'ไม่พบใบหน้าในรูปนี้ การปรับใบหน้าจะไม่มีผล (ใช้ฟิลเตอร์ได้)',
'Repérage du visage indisponible sur cet appareil.':'อุปกรณ์นี้ใช้การหาใบหน้าไม่ได้',
'Tous':'ทั้งหมด','Cinéma':'ภาพยนตร์','Pellicules':'ฟิล์ม','Mes looks':'ลุคของฉัน','Original':'ต้นฉบับ','sans look':'ไม่ใส่ลุค','Suggéré :':'แนะนำ:','Assistant de style':'ผู้ช่วยสไตล์','Appliquer':'ใช้',
'ex. plus froid et dramatique, style Dune':'เช่น เย็นขึ้นและดราม่า แบบ Dune','Créer et importer':'สร้างและนำเข้า','Mesurer un film':'วัดสีจากภาพยนตร์','Importer .cube':'นำเข้า .cube','Sauver mes réglages':'บันทึกการตั้งค่า','Copier les réglages':'คัดลอกการตั้งค่า','Coller':'วาง',
'Série de photos':'แต่งหลายรูป','Traiter une série…':'แต่งทีละหลายรูป…','Réglage Auto pour chaque photo':'ปรับอัตโนมัติทุกรูป','Annuler':'ยกเลิก','Enregistrer':'บันทึก','Enregistrer un préréglage':'บันทึกพรีเซ็ต','Nom du préréglage':'ชื่อพรีเซ็ต',
'Profil de rendu':'โปรไฟล์ภาพ','Neutre':'กลาง','Standard':'มาตรฐาน','Vif':'สดใส','Paysage':'ทิวทัศน์',
'Exposition':'ความสว่าง','Contraste':'คอนทราสต์','Hautes lum.':'ไฮไลต์','Ombres':'เงา','Blancs':'ขาว','Noirs':'ดำ','Température':'อุณหภูมิสี','Teinte':'โทนสี','Vibrance':'ความสดของสี','Saturation':'ความอิ่มสี',
'Mélangeur de couleurs':'ปรับสีแยกช่อง','Tons chair':'สีผิว','Uniformité':'ผิวสม่ำเสมอ','Teinte peau':'โทนผิว','Protéger les tons chair des looks':'ปกป้องสีผิวจากลุค',
'Tons moyens':'โทนกลาง','Hautes lumières':'ไฮไลต์','Global':'ทั้งภาพ','Lum. ombres':'ความสว่างเงา','Lum. moyens':'ความสว่างโทนกลาง','Lum. hautes':'ความสว่างไฮไลต์','Lum. globale':'ความสว่างรวม','Mélange':'การผสม','Équilibre':'สมดุล',
'Luminance':'ความสว่าง','Rouge':'แดง','Vert':'เขียว','Bleu':'น้ำเงิน','Orange':'ส้ม','Jaune':'เหลือง','Aqua':'ฟ้าน้ำทะเล','Violet':'ม่วง','Magenta':'ชมพูม่วง',
'Touche la courbe pour ajouter un point, fais-le glisser. Double-tape un point pour le retirer.':'แตะเส้นเพื่อเพิ่มจุดแล้วลาก แตะสองครั้งที่จุดเพื่อลบ','Réinitialiser la courbe':'รีเซ็ตเคิร์ฟ',
'Texture':'เท็กซ์เจอร์','Clarté':'ความคมชัด','Correction voile':'ลดหมอก','Vignette':'ขอบมืด','Pellicule':'ฟิล์ม','Grain':'เกรนฟิล์ม','Halation':'แสงฟุ้งแดง','Bloom':'แสงฟุ้ง','Taille du grain':'ขนาดเกรน',
'Netteté':'ความคม','Réduction bruit':'ลดนอยส์','Libre':'อิสระ','Redresser':'ปรับเอียง','Paysage ⇄':'แนวนอน ⇄','Portrait ⇅':'แนวตั้ง ⇅','Horizon auto':'ปรับขอบฟ้าอัตโนมัติ','Pivoter 90°':'หมุน 90°','Réinitialiser':'รีเซ็ต',
'Fais glisser l\'image pour placer le cadre, tire les coins ou les bords pour le redimensionner. Le recadrage s\'applique quand tu quittes cet onglet.':'ลากรูปเพื่อจัดกรอบ ดึงมุมหรือขอบเพื่อปรับขนาด การครอปจะใช้เมื่อออกจากแท็บนี้',
'Ciel':'ท้องฟ้า','Sujet':'ตัวแบบ','Arrière-plan':'พื้นหลัง','Dégradé':'ไล่ระดับ','Redétecter le ciel':'หาท้องฟ้าใหม่','Toucher pour ajouter':'แตะเพื่อเพิ่ม','Toucher pour retirer':'แตะเพื่อลบ','Pinceau':'แปรง','Gomme':'ยางลบ','Taille pinceau':'ขนาดแปรง',
'Flou (portrait)':'เบลอ (พอร์ตเทรต)','Position':'ตำแหน่ง','Fondu':'ความนุ่ม','Afficher la zone du masque':'แสดงพื้นที่มาสก์','Remettre ce masque à zéro':'รีเซ็ตมาสก์นี้','Retirer tous les masques':'ลบมาสก์ทั้งหมด',
'Ciel détecté. Règle-le indépendamment du reste.':'พบท้องฟ้าแล้ว ปรับแยกจากส่วนอื่นได้',
'Export…':'บันทึก…','Format d\'export':'รูปแบบไฟล์','JPEG qualité maximale':'JPEG คุณภาพสูงสุด','Le plus léger, pour partager':'ไฟล์เล็กสุด สำหรับแชร์','PNG sans perte':'PNG ไม่สูญเสียคุณภาพ','8 bits, aucune compression destructive':'8 บิต ไม่บีบอัดคุณภาพ',
'TIFF 16 bits':'TIFF 16 บิต','Toute la profondeur du RAW, pour retravailler ailleurs':'เก็บข้อมูล RAW ครบ สำหรับแต่งต่อที่อื่น',
'Export prêt ✓':'พร้อมบันทึก ✓','Enregistrer dans Photos / partager':'บันทึกลงรูปภาพ / แชร์','Enregistrer dans Fichiers':'บันทึกลงไฟล์','Fermer':'ปิด','Rétablir':'ทำซ้ำ',
'Tes rushs':'คลิปของคุณ','◀ Avancer':'◀ เลื่อนก่อน','Reculer ▶':'เลื่อนหลัง ▶','Supprimer':'ลบ','Le style':'สไตล์','🎬 Cinématique':'🎬 ภาพยนตร์','plans longs, fondus':'ช็อตยาว เฟดนุ่ม','⚡ Dynamique':'⚡ เร้าใจ','coupes rapides, rampes':'ตัดเร็ว เปลี่ยนความเร็ว',
'📱 Reel 15 s':'📱 รีล 15 วิ','vertical, rythmé':'แนวตั้ง จังหวะเร็ว','Format':'สัดส่วน','Durée':'ความยาว','Selon les rushs':'ตามคลิป','Musique':'เพลง','Aucune : tu l\'ajouteras sur Instagram/TikTok':'ไม่มี: ใส่เพลงทีหลังใน Instagram/TikTok','Choisir':'เลือก','Retirer':'เอาออก',
'Titre au début (facultatif)':'ชื่อเรื่องตอนต้น (ไม่บังคับ)','✨ Créer mon film':'✨ สร้างวิดีโอ','Regarde et exporte':'ดูและบันทึก','▶ Voir le film':'▶ ดูวิดีโอ','■ Arrêter':'■ หยุด','⚙ Réglages avancés (couleur, effets, courbes…)':'⚙ ตั้งค่าขั้นสูง (สี เอฟเฟกต์ เคิร์ฟ…)',
'← Revenir au mode simple':'← กลับโหมดง่าย','Ajouter des rushs':'เพิ่มคลิป','Ajouter au montage':'เพิ่มในวิดีโอ','Autres fichiers':'ไฟล์อื่น','Photos':'รูปภาพ','Vidéos':'วิดีโอ','Tout':'ทั้งหมด',
'Aucune musique':'ไม่มีเพลง','Calage sur le rythme':'ตัดตามจังหวะ','Caler les coupes':'ตัดตามจังหวะเพลง','Transition entre clips':'ทรานสิชัน','Coupe franche':'ตัดตรง','Fondu enchaîné':'เฟดซ้อน','Fondu au noir':'เฟดดำ','Flash blanc':'แฟลชขาว','Titres':'ข้อความ',
'Fondus début et fin':'เฟดตอนต้นและท้าย','Résolution d\'export':'ความละเอียด','Durée totale':'ความยาวรวม','Montage automatique':'ตัดต่ออัตโนมัติ','Créer le montage auto':'ตัดต่ออัตโนมัติ','Rythme':'จังหวะ','Durée du film':'ความยาววิดีโอ',
'Correction auto appliquée (analyse de l\'image)':'ปรับภาพอัตโนมัติแล้ว','Ouvre d\'abord une photo':'เปิดรูปก่อน','Ouvre d\'abord une image':'เปิดรูปก่อน','Format non lu (essaie un JPEG)':'เปิดไฟล์นี้ไม่ได้ (ลองใช้ JPEG)','Impossible d\'ouvrir ce fichier':'เปิดไฟล์นี้ไม่ได้',
'Réglages copiés':'คัดลอกการตั้งค่าแล้ว','Rien à coller':'ไม่มีอะไรให้วาง','Erreur pendant l\'export':'บันทึกไม่สำเร็จ','Échec de l\'enregistrement':'บันทึกไม่สำเร็จ','Préparation de l\'export…':'กำลังเตรียมบันทึก…','Export en cours…':'กำลังบันทึก…','Chargement…':'กำลังโหลด…','Ouverture…':'กำลังเปิด…',
'Masque remis à zéro':'รีเซ็ตมาสก์แล้ว','Tous les masques sont retirés : l\'image est réglée globalement':'ลบมาสก์ทั้งหมดแล้ว','Pas de ciel détecté : touche le ciel sur la photo':'ไม่พบท้องฟ้า แตะที่ท้องฟ้าในรูป',
'Sujet détecté. Touche pour ajouter un autre sujet ou en retirer un.':'พบตัวแบบแล้ว แตะเพื่อเพิ่มหรือลบ','Installer Studio Ciné':'ติดตั้ง Studio Ciné','Auto ✓':'อัตโนมัติ ✓','Correction auto retirée':'ยกเลิกการปรับอัตโนมัติแล้ว','Correction auto appliquée — touche encore « Auto ✓ » pour la retirer':'ปรับอัตโนมัติแล้ว แตะ «อัตโนมัติ ✓» อีกครั้งเพื่อยกเลิก','Analyse impossible sur cet appareil : image laissée telle quelle':'วิเคราะห์ภาพไม่ได้ในเครื่องนี้ ภาพยังเหมือนเดิม','OK':'ตกลง'
};
const PRE=[['Fichier exporté : ','บันทึกไฟล์แล้ว: '],['Rendu ','กำลังเรนเดอร์ '],['Look « ','ลุค « '],['Préréglage « ','พรีเซ็ต « '],['Échec de l\'export : ','บันทึกไม่สำเร็จ: '],['Montage auto prêt : ','ตัดต่อเสร็จแล้ว: '],['Plan ','ช็อต '],['Enregistré dans ','บันทึกไว้ที่ ']];
const RX=[[/^(\d+) plan\(s\) · film de (.+) · touche un plan pour le couper$/,'$1 ช็อต · ยาว $2 · แตะช็อตเพื่อตัด'],[/^(\d+) visages repérés ✓ — règle les curseurs ci-dessous\.$/,'พบ $1 ใบหน้า ✓ ปรับแถบเลื่อนด้านล่างได้เลย'],
  [/^Ajoute tes rushs avec le \+.*$/,'เพิ่มคลิปด้วยปุ่ม + เลือกสไตล์ แล้วแตะ «สร้างวิดีโอ»']];
function tr(s){const t=s.trim();if(!t)return null;if(TH[t])return s.replace(t,TH[t]);for(const[a,b] of PRE)if(t.startsWith(a))return s.replace(a,b);for(const[r,b] of RX)if(r.test(t))return t.replace(r,b);return null}
window.SC_tr=tr;
if(L!=='th')return;
function walk(root){if(root.nodeType===3){if(root.parentElement&&root.parentElement.closest('h1'))return;const v=tr(root.nodeValue);if(v!==null&&v!==root.nodeValue)root.nodeValue=v;return}
  if(root.nodeType!==1||root.tagName==='SCRIPT'||root.tagName==='STYLE'||root.tagName==='H1')return;
  for(const a of['placeholder','title','aria-label']){const x=root.getAttribute&&root.getAttribute(a);if(x){const v=tr(x);if(v!==null)root.setAttribute(a,v)}}
  for(const c of root.childNodes)walk(c)}
const mo=new MutationObserver(ms=>{for(const m of ms){if(m.type==='characterData')walk(m.target);else for(const n of m.addedNodes)walk(n)}});
function start(){walk(document.body);mo.observe(document.body,{childList:true,subtree:true,characterData:true})}
if(document.body)start();else document.addEventListener('DOMContentLoaded',start);
})();
