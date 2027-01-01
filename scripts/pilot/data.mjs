import {randomBytes} from "node:crypto";
import {publicClinic,visibilityVersion} from "../../src/features/appointments/services/directory.js";
import {days,services} from "../../src/features/veterinarian/utils/clinic.js";
import {dateKey,dayMs,slotId,startMillis} from "../../src/features/appointments/utils/schedule.js";
import {day} from "../../src/features/impact/metrics.js";

const people = [
  ["sara","سارة الندى","أنشئي بلاغ طوارئ وتابعي عروض المساعدة"],
  ["omar","عمر السهل","قدّم عرض مساعدة وتحقق من أثرك الشخصي"],
  ["lina","لينا الروابي","راجعي طلب تبنٍّ معلّق"],
  ["yazan","يزن نور","تابع طلب التبني المحجوز"],
  ["dana","دانا الورد","راجعي حيوانك وسجل التطعيم"],
  ["ali","علي الصفصاف","تابع البلاغ المفقود"],
  ["rania","رانيا فجر","راجعي المنشورات والتعليقات"],
  ["sami","سامي بدر","تابع بلاغ العثور على حيوان"],
  ["reem","ريم الغيم","تحققي من سجل تبنٍّ مكتمل"],
  ["laith","ليث الجبل","تابع موعد العيادة"],
  ["huda","هدى جمال","شاهدي المساهمات الموثقة"],
  ["mazen","مازن السرو","راجع طلب التبني المعلّق"],
  ["aya","آية الحقول","راجعي بلاغ الطوارئ المفتوح"],
  ["noor","نور شمس","جرّبي التفاعل مع المنشورات"],
  ["vet","رنا السوسن","اقبلي موعداً وأكملي الزيارة السابقة","veterinarian","verified"],
  ["vetwait","باسل زهر","عدّل طلب توثيق العيادة","veterinarian","pending"],
  ["vetretry","سلمى الريحان","صححي بيانات الترخيص","veterinarian","rejected"],
  ["rescue","كريم الوادي","راجع التخصصات الموثقة وقدّم المساعدة","rescuer","verified"],
  ["rescuewait","هبة نسيم","راجعي طلب الإنقاذ المعلّق","rescuer","pending"],
  ["rescueretry","أنس النخيل","صحح طلب التوثيق المرفوض","rescuer","rejected"],
];
export function accounts(run,local) {
  const list = local ? [...people,["operator","مشرف التجربة","راجع التوثيق والإحصائيات","admin","active"]] : people;
  return list.map(([key,name,scenario,specialty=null,verificationStatus="not_required"])=>({
    key,name,scenario,uid:"pilot-"+run+"-"+key,email:key+"."+run+"@example.com",
    password:"Qa7!"+randomBytes(20).toString("base64url"),
    accountType:specialty==="admin"?"admin":specialty?"professional":"personal",
    specialty,verificationStatus,activities:[],
  }));
}

const image={imageUrl:null,imagePublicId:null};
const location={latitude:31.9539,longitude:35.9106};
const area="عمّان";
export function dataset(state) {
  const {accounts,project,admin,anchor}=state;
  const users=Object.fromEntries(accounts.map(a=>[a.key,a]));
  const uid=k=>users[k].uid;
  const docs=new Map();
  const review={project,sos:{},adoptions:[],reunions:[],exclude:[]};
  const at=(ago,minutes=0)=>new Date(anchor-ago*dayMs+minutes*60000);
  const phone=k=>"+120255501"+String(accounts.indexOf(users[k])+10);
  const code=k=>("Rifq"+state.run+k).padEnd(20,"0");
  for(const a of accounts) a.activities=[];
  function put(path,data,...participants) {
    if(docs.has(path)) throw Error("Duplicate "+path);
    docs.set(path,data);
    for(const key of new Set(participants)) users[key].activities.push(path);
  }
  for(const a of accounts){
    const {key,uid:id,name,email,accountType,specialty,verificationStatus:status}=a;
    if(key==="operator"){put("administrators/"+id,{active:true},key);continue}
    const profile={uid:id,name,email,accountType,specialty,verificationStatus:status,createdAt:at(132),updatedAt:at(132)};
    if(specialty){
      const pending=status==="pending", verified=status==="verified", submittedAt=at(verified?129:pending?3:19);
      const updatedAt=pending?submittedAt:at(verified?125:16);
      const rejectionReason=status==="rejected"?"يرجى إرفاق مرجع مهني واضح":null;
      const request={ownerId:id,specialty,status,submittedAt,updatedAt,rejectionReason};
      profile.updatedAt=updatedAt;
      if(specialty==="veterinarian"){
        profile.clinic={name:"عيادة "+name.split(" ")[0]+" التجريبية",location};
        Object.assign(request,{practiceLicenseNumber:"SIM-1"+key.length,clinicLicenseNumber:"SIM-2"+key.length});
        if(verified){
          Object.assign(profile.clinic,{...image,address:area,description:"عيادة محاكاة تعليمية",workingDays:days,
            openingTime:"08:00",closingTime:"20:00",services,whatsappNumber:phone(key)});
          profile.clinicPublicationVersion=visibilityVersion;
          const projection=publicClinic(profile);
          if(!projection) throw Error("Clinic not bookable");
          put("publicClinics/"+id,{...projection,updatedAt},key);
        }
      }else Object.assign(request,{fullName:name,years:4,phone:phone(key),specialties:["dogs","cats"],
        approved:verified?["dogs","cats"]:[],evidence:"مرجع تدريبي تجريبي",organization:"فريق المحاكاة"});
      if(!pending){
        const auditId=code("v"+accounts.indexOf(a));
        Object.assign(request,{auditId,reviewedVersion:submittedAt});
        profile.auditId=auditId;
        put("badgeBlocks/"+id,{blocked:!verified},key);
        put("moderationAudit/"+auditId,{adminId:admin,targetId:id,subjectId:id,action:verified?"approve":"reject",
          reason:rejectionReason||"مراجعة محاكاة",at:updatedAt},key);
      }
      put("verificationRequests/"+id,request,key);
    }
    put("users/"+id,profile,key);
  }

  const pets=[
    ["sara","لوز","قط","ذكر",840,"4"],["omar","برق","كلب","ذكر",680,"12"],
    ["lina","لولو","أرنب","أنثى",430,"2"],["dana","مشمش","قط","ذكر",912,"5"],
    ["laith","فلفل","طائر","ذكر",320,"0.08"],["huda","وردة","قطة","أنثى",555,"3.5"],
    ["noor","بيلا","كلب","أنثى",1140,"16"],["sami","سكر","أرنب","ذكر",398,"2.3"],
  ];
  for(const [owner,name,species,gender,age,weight] of pets){
    put("pets/"+code(owner),{ownerId:uid(owner),name,species,gender,birthDate:day(+at(age)),breed:"محلي",
      weight,health:"جيد",...image,createdAt:at(120),updatedAt:at(120)},owner);
  }
  for(const [owner,ago,vaccineName] of [["dana",95,"الثلاثي"],["sara",64,"السعار"],["omar",25,"السعار"]]){
    put("pets/"+code(owner)+"/vaccinations/first",{ownerId:uid(owner),vaccineName,vaccinationDate:at(ago),
      nextVaccinationDate:at(ago-365),reminderStatus:"pending",clinicName:"عيادة رنا التجريبية",notes:"",
      createdAt:at(ago,120),updatedAt:at(ago,120)},owner);
  }
  for(const [owner,ago,conditionName] of [["noor",82,"التهاب الأذن"],["huda",12,"حساسية الجلد"]])
    put("pets/"+code(owner)+"/medicalRecords/visit",{ownerId:uid(owner),conditionName,diagnosisDate:at(ago),
      symptoms:"حكّة",treatment:"متابعة العيادة",nextFollowUpDate:null,reminderStatus:null,status:"recovered",
      clinicName:"عيادة رنا التجريبية",notes:"",createdAt:at(ago,240),updatedAt:at(ago-6)},owner);

  // Days before launch, owner, case, result, then [volunteer, first offer minutes, confirmed].
  const incidents=[
    [119,"sara","هر عالق في مصرف","rescued",["omar",7,true],["huda",13,true]],
    [107,"sami","حمامة مصابة بالجناح","resolved",["lina",24,true]],
    [93,"mazen","جرو بالقرب من المدرسة","rescued",["rescue",9,true]],
    [81,"reem","قطة تبحث عن مأوى","other"],
    [77,"dana","كلب يحتاج نقلاً للعيادة","rescued",["omar",18,true],["vet",23,true]],
    [62,"laith","طائر في شرفة مرتفعة","resolved"],
    [48,"aya","قطة مصابة قرب السوق","rescued",["huda",4,true],["sara",14,false]],
    [35,"yazan","جرو مريض في الحديقة","rescued",["vet",12,true]],
    [26,"sara","قطط صغيرة تحت المطر","rescued",["lina",15,true],["omar",22,true]],
    [18,"noor","طائر لا يستطيع الطيران","other",["ali",31,false]],
    [9,"ali","أرنب يحتاج إلى مأوى","rescued",["sara",8,true]],
    [5,"dana","قطة عالقة على سطح","rescued",["rescue",6,true]],
    [3,"sami","كلب يعرج قرب موقف الحافلات","resolved",["omar",17,false]],
    [2,"aya","جرو يحتاج إلى مساعدة",null,["huda",10,false]],
    [1,"sara","قطة صغيرة بحاجة لنقل آمن",null],
  ];
  for(const [i,[ago,owner,description,outcome,...offers]] of incidents.entries()){
    const id=code("s"+(100+i)),path="sos/"+id,receipt=code("c"+(100+i));
    const report={ownerId:uid(owner),status:outcome?"resolved":offers.length?"in_progress":"active",
      ...image,location,address:{city:area},whatsappNumber:phone(owner),caseType:description.includes("مريض")?"sick":"injured",
      description,createdAt:at(ago)};
    if(outcome){
      Object.assign(report,{outcome,resolvedAt:at(ago,95)});
      if(offers.some(o=>o[2])) put(path+"/closure/receipt",{key:receipt},owner);
      if(offers.some(o=>o[2])) put("sosClosures/"+receipt,{ownerId:uid(owner),reportId:id},owner);
      review.sos[id]={rescued:outcome==="rescued",helpers:[]};
    }
    put(path,report,owner);
    for(const [helper,minute,confirmed] of offers){
      const vet=helper==="vet";
      put(path+"/offers/"+uid(helper),{helperId:uid(helper),helperName:users[helper].name,
        assistanceType:vet?"veterinary":helper==="rescue"?"rescue":"transport",
        ...(vet?{professionalRole:"veterinarian"}:{}),message:"يمكنني المساعدة الآن",createdAt:at(ago,minute)},helper);
      if(confirmed){
        put("helperStats/"+uid(helper)+"/results/"+receipt,{stars:null,rated:0},helper);
        review.sos[id].helpers.push(uid(helper));
      }
      if(!outcome) put(path+"/flags/"+uid(helper),{reason:"incorrect_location",status:"pending",
        explanation:"يرجى التأكد من مكان البلاغ",createdAt:at(ago,25)},helper);
    }
  }

  for(const [key,owner,ago,kind,name,type,description,outcome] of [
    ["bell","lina",110,"lost","جرس","قط","قط أبيض بطوق أزرق","reunited"],
    ["bellFound","noor",109,"found","","قط","قط أبيض يرتدي طوقاً أزرق","reunited"],
    ["sky","rania",58,"lost","سما","طائر","ببغاء أخضر","unmatched"],
    ["star","huda",21,"lost","نجمة","كلب","كلبة صغيرة سوداء","reunited"],
    ["pepper","ali",4,"lost","فلفل","قط","قط رمادي بعينين خضراوين"],
    ["park","sami",2,"found","","أرنب","أرنب أبيض قرب الحديقة"],
  ]) put("lostFoundReports/"+key,{kind,name,type,description,area,eventDate:day(+at(ago)),phone:phone(owner),
    ownerId:uid(owner),status:outcome?"closed":"active",createdAt:at(ago),...image,
    ...(outcome?{closedAt:at(ago-2),outcome}:{})},owner);
  review.reunions.push(["bell","bellFound"],["star"]);

  for(const [i,[owner,ago,name,type,status,applicant,decision]] of [
    ["sami",104,"توت","أرانب","adopted","reem","accepted"],
    ["mazen",52,"ليو","قطط","adopted","ali","accepted"],
    ["rania",15,"نسمة","طيور","adopted","dana","accepted"],
    ["sara",10,"بندق","كلاب","reserved","yazan","accepted"],
    ["lina",6,"لؤلؤ","قطط","available","mazen","pending"],
    ["omar",11,"فستق","أرانب","available","laith","rejected"],
    ["aya",1,"نجم","قطط","available"],
  ].entries()){
    const id=code("a"+(100+i)),path="adoptionListings/"+id;
    const request=applicant?id+"_"+uid(applicant):"";
    put(path,{ownerId:uid(owner),name,type,gender:"ذكر",ageMonths:ago<20?8:15,area,description:name+" أليف ويحتاج إلى بيت آمن",
      whatsappNumber:phone(owner),...image,status,createdAt:at(ago),acceptedRequestId:decision==="accepted"?request:"",
      updatedAt:at(status==="adopted"?ago-6:status==="reserved"?ago-3:ago)},owner);
    if(applicant){
      const createdAt=at(ago-1);
      put(path+"/internal/inbox",{submittedAt:createdAt},owner);
      put("adoptionRequests/"+request,{applicantId:uid(applicant),applicantName:users[applicant].name,
        whatsappNumber:phone(applicant),message:"لدي مكان مناسب للعناية به",listingId:id,ownerId:uid(owner),
        animalName:name,status:decision,createdAt,...(decision!=="pending"?{updatedAt:at(ago-3)}:{})},owner,applicant);
    }
    if(status==="adopted") review.adoptions.push(id);
  }

  const clinic=docs.get("publicClinics/"+uid("vet"));
  for(const [owner,ago,timeKey,status,service] of [
    ["dana",95,540,"completed","تطعيمات"],["noor",82,630,"completed","فحص عام"],
    ["sara",64,600,"completed","تطعيمات"],["lina",37,780,"completed","الأسنان"],
    ["omar",25,540,"completed","تطعيمات"],["huda",12,690,"completed","فحص عام"],
    ["sami",6,750,"completed","فحص عام"],["noor",8,780,"cancelled","فحص عام"],
    ["lina",3,570,"rejected","فحص عام"],["dana",1,720,"accepted","فحص عام"],
    ["sara",-2,660,"pending","فحص عام"],["laith",-3,540,"accepted","فحص عام"],
  ]){
    const petId=code(owner),pet=docs.get("pets/"+petId),key=dateKey(at(ago)),slot=slotId(key,timeKey);
    const id="visit"+slot,appointmentDateTime=new Date(startMillis(key,timeKey));
    const createdAt=at(ago+6),decision=at(ago+4),completedAt=new Date(+appointmentDateTime+1800000);
    const fields={pending:{},accepted:{acceptedAt:decision},rejected:{rejectedAt:decision},
      cancelled:{cancelledAt:decision,cancelledBy:uid(owner)},completed:{acceptedAt:decision,completedAt}}[status];
    put("veterinaryAppointments/"+id,{ownerId:uid(owner),ownerName:users[owner].name,veterinarianId:uid("vet"),
      veterinarianName:clinic.veterinarianName,clinicName:clinic.clinicName,clinicImageUrl:null,
      clinicPhone:clinic.whatsappNumber,clinicLocation:location,petId,petSnapshot:{name:pet.name,species:pet.species,imageUrl:null},
      whatsappNumber:phone(owner),visitReason:service,service,notes:"",dateKey:key,timeKey,slotId:slot,
      appointmentDateTime,status,createdAt,...fields,updatedAt:status==="pending"?createdAt:status==="completed"?completedAt:decision},owner,"vet");
    if(!["rejected","cancelled"].includes(status))
      put("clinicSlots/"+uid("vet")+"/slots/"+slot,{appointmentId:id,dateKey:key,timeKey,createdAt},"vet");
  }

  function author(k){
    return {authorId:uid(k),authorName:users[k].name,authorVerified:users[k].verificationStatus==="verified"};
  }
  for(const [ago,writer,text,likes,comments] of [
    [113,"vet","ما أكثر الأسئلة التي ترغبون بطرحها في زيارة العيادة؟",["sara","omar","aya"],[["sara","كيف أجهّز قطتي للزيارة؟"]]],
    [87,"huda","شكراً لمن ساعد في نقل القط المصاب",["ali","reem"],[]],
    [56,"rescue","نبحث عن متطوعين لتنظيم يوم توعية",["sara","rania","sami","lina"],[["sami","أستطيع المشاركة"]]],
    [33,"rania","من لديه تجربة مع تبنّي الأرانب؟",["lina"],[["reem","يسعدني أن أشارك تجربتي"]]],
    [16,"omar","جهزت مأوى شتوياً للقطط",["dana","noor","aya","sami","mazen"],[["noor","فكرة رائعة"],["dana","هل يمكن شرح الطريقة؟"]]],
    [5,"sara","موعد اللقاء غداً في الحديقة",["ali","omar"],[["ali","أي حديقة تقصدين؟"]]],
    [1,"noor","تجربتي الأولى مع سجل التطعيمات كانت سهلة",["laith"],[]],
  ]){
    const path="communityPosts/story"+ago;
    put(path,{...author(writer),text,images:[],authorPhotoUrl:null,createdAt:at(ago),updatedAt:at(ago)},writer);
    likes.forEach((k,i)=>put(path+"/likes/"+uid(k),{userId:uid(k),createdAt:at(ago,13+i*9)},k));
    comments.forEach(([k,text],i)=>put(path+"/comments/"+code(k),{...author(k),text,createdAt:at(ago,83+i*17)},k));
    if(writer==="sara") put(path+"/reports/"+uid("ali"),{reporterId:uid("ali"),reason:"أخرى",
      explanation:"المكان غير واضح، يرجى التأكد",status:"pending",createdAt:at(ago,100)},"ali");
  }
  return {docs,review};
}
