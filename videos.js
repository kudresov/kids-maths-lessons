/* Video options per lesson, researched 2026-12-02 from YouTube search: BBC (BBC Bitesize for Teachers, CBeebies) first,
   then by views. Views and likes were read from YouTube that day; every video allowed embedding. Not watched end to end.
   The lesson plays ONE video in its Intro: the pick in video-picks.js (chosen in #/review), else the first option here.
   A pick of "none" means no video for that lesson. */
(function () {
  function v(id, title, channel, minutes, views, likes) { return { id: id, title: title, channel: channel, minutes: minutes, views: views, likes: likes, bbc: /BBC|CBeebies/.test(channel), url: "https://www.youtube.com/watch?v=" + id }; }
  var L = {
    "fractions/what": [
      v("Cy2qMba9ruk", "What is a fraction?", "BBC Bitesize for Teachers", 2, 17248, 38),
      v("lwvqfGUJKqM", "Fractions", "BBC Bitesize for Teachers", 4, 9039, 33),
      v("362JVVvgYPE", "Fractions!", "Scratch Garden", 7, 10262507, 45813),
      v("n0FZhQ_GkKw", "Let's Learn Fractions!", "KLT Wild", 3, 5019694, 19843),
      v("jOvfTvSIF9k", "The Great Outdoors Fraction Picnic", "Numberblocks", 6, 944931, 1079)
    ],
    "fractions/topbottom": [
      v("362JVVvgYPE", "Fractions!", "Scratch Garden", 7, 10262507, 45813),
      v("3XOt1fjWKi8", "Numerator and denominator of a fraction", "Khan Academy", 3, 1778073, 2262),
      v("6YGqtK6BN_Y", "Fractions are Parts of a Whole", "Jack Hartmann Kids Music Channel", 3, 1518990, 5257),
      v("FSTlQjxznUg", "Fractions for kids - Mathematics for kids", "Smile and Learn - English", 7, 1205347, 5774)
    ],
    "fractions/bigger": [
      v("jx9SDcidYH8", "Ordering and comparing fractions", "BBC Bitesize for Teachers", 4, 5074, 12),
      v("KNdUJQ_qd4U", "Comparing Fractions", "mathantics", 7, 3049340, 29607),
      v("u_QTuWj107o", "Comparing Fractions", "Math with Mr. J", 8, 1328480, 10012),
      v("cNcWJxiOMsw", "Comparing the Size of Unit Fractions", "Maths with Mum", 7, 11536, 69)
    ],
    "fractions/wall": [
      v("dBZ2QGZBH6M", "Equivalent Fractions", "Math with Mr. J", 6, 2350961, 17836),
      v("W72eW83rrC8", "Equivalent Fractions", "EasyTeaching", 4, 330078, null),
      v("oXRM-FdOE8w", "Equivalent Fractions", "corbettmaths", 5, 41764, null),
      v("NQ6ORyNOuY0", "Maths - Fraction Walls (Primary School Maths Lesson)", "Kev Maher", 11, 28578, 235),
      v("fiv7Y7Rf-14", "Using a Fraction Wall to find Equivalent Fractions (ages 7+)", "Tutoring Heroes", 4, 4422, 24)
    ],
    "fractions/more": [
      v("EpXCr2iax5E", "Improper Fractions to Mixed Numbers", "Math with Mr. J", 6, 2416368, 24578),
      v("GpumUOiGS6Q", "Change an Improper Fraction into a Mixed Number", "Let's Do Math", 3, 1913541, 16493),
      v("KEmCZGbd4R8", "Improper Fractions & Mixed Numbers", "EasyTeaching", 4, 1052180, 6666),
      v("qN1vZxtvicg", "Mixed Numbers for Kids! - An Introduction to Mixed Numbers", "Doodles and Digits | Educational Math Videos", 4, 172838, 1398),
      v("ubSuqP8TZNw", "Mixed Numbers", "corbettmaths", 5, 14578, null)
    ],
    "decimals/tenths": [
      v("Ue9xyMkwa3g", "How to write decimals", "BBC Bitesize for Teachers", 1, 3784, 6),
      v("fxCXHQBUidU", "Decimal Place Value Song", "Numberock", 3, 2374322, 16294),
      v("ibR_iBxnITE", "Writing Tenths and Hundredths (Decimals and Fractions)", "Math with Mr. J", 5, 483865, 2757),
      v("asOD7H6C8ig", "Decimal Models: Tenths", "Math with Mr. J", 4, 258156, 1776),
      v("dEPt9rsty84", "Tenths and Hundredths Explained Clearly", "Maths with Mrs B.", 4, 21570, 90)
    ],
    "decimals/hundredths": [
      v("mSU6qp2va5I", "How to write money as a decimal", "BBC Bitesize for Teachers", 1, 7243, 15),
      v("BQn3FHqH6WU", "Place Value: Tenths & Hundredths- 4th grade", "Mr. Álvarez", 5, 210226, 1365),
      v("EPdoKP5xul4", "Money - Converting pounds and pence for Year 3 and KS2", "Classroom Secrets Ltd", 6, 5649, 22),
      v("RukPV4rSmu8", "Year 4 Teaching Decimals Place Value With Abacus", "Maths Mind Benders", 7, 1039, 3)
    ],
    "decimals/numberline": [
      v("s8grx1FKkNU", "4th Grade - Math - Fractions and Decimals on a Number Line - Topic Overview", "Education Galaxy", 3, 210247, 925),
      v("z9RlPXl4r7A", "Decimal Fractions on the Number Line", "Adrian Smallwood", 4, 155515, 1078),
      v("FvKJGPg60n8", "Decimals on a number line", "Stephanie MacPhail", 7, 79909, 471),
      v("d37RFvToxRA", "How to Show Decimals on a Number Line", "Maths with Mum", 7, 5143, 13)
    ],
    "decimals/bigger": [
      v("RHUl4kZDD6c", "Comparing Decimals", "Numberock", 4, 1529882, 8155),
      v("rALUd3wW29s", "Comparing Decimal Numbers - Math Antics Extras", "mathantics", 5, 259341, 2189),
      v("w0or6RJrBWI", "Comparing Decimals", "Scholastic", 2, 158165, 421),
      v("2J-qikp7vTs", "Ordering Decimals", "corbettmaths", 6, 45209, null),
      v("HPcbRCZun8E", "How Do You Compare Decimals?", "Twinkl Educational Publishing", 3, 1028, 6)
    ],
    "decimals/moving": [
      v("aa8R5tSHEng", "Dividing Decimals by 10, 100 and 1000", "Let's Do Math", 3, 565352, 4688),
      v("GfL0s6tCNV4", "Multiplying Decimals by 10, 100, 1000", "Let's Do Math", 5, 516884, 4314),
      v("kHWnoC-B2bo", "Multiplication of Decimals by 10, 100, 1000", "Periwinkle", 3, 352973, 3414),
      v("qJB19dAZPpY", "Multiply and Divide by Powers of 10 - Math Antics Extras", "mathantics", 5, 192510, 1690)
    ],
    "decimals/adding": [
      v("PnwLv6khwk8", "Adding and Subtracting Decimals (How to)", "Math with Mr. J", 6, 1188500, 10195),
      v("n-OcbG1FlBQ", "Adding & Subtracting Decimals Song", "Numberock", 3, 895229, 4888),
      v("WwKLA-6S-e0", "How to Add Decimals", "Math with Mr. J", 5, 861854, 7690),
      v("R4bzu2nS3xE", "Adding Decimals", "corbettmaths", 7, 27815, null)
    ],
    "roman/letters": [
      v("z1UmAgekzbs", "Roman Numerals", "The Banditz", 3, 2240195, 12644),
      v("49oWYxExWKE", "How to Read Roman Numerals", "Socratica Kids", 5, 867384, 7644),
      v("NrnXsKYpLJM", "Roman Numerals For Kids", "Homeschool Pop", 6, 823856, 5986),
      v("MVRzKsFbhVc", "How Do You Read and Write Roman Numerals?", "Twinkl Educational Publishing", 4, 7231, 26)
    ],
    "roman/add": [
      v("49oWYxExWKE", "How to Read Roman Numerals", "Socratica Kids", 5, 867384, 7644),
      v("NrnXsKYpLJM", "Roman Numerals For Kids", "Homeschool Pop", 6, 823856, 5986),
      v("ksQrG8uDvhY", "ROMAN NUMERALS 🏛 Introduction 📝 Episode I ☝🏻 I, II, III, IV...", "Smile and Learn - English", 6, 184403, 828),
      v("z4zs3n5CY_4", "Read Roman numerals to 100", "Simon Rigelsford", 4, 2141, 16)
    ],
    "roman/takeaway": [
      v("NrnXsKYpLJM", "Roman Numerals For Kids", "Homeschool Pop", 6, 823856, 5986),
      v("gmR6R910Wjc", "Writing Roman Numerals", "Periwinkle", 8, 252494, 1994),
      v("Po8ScpyOUYQ", "Roman Numerals Lesson", "Homeschool Pop", 6, 164715, 1402),
      v("uIbJ3GdC5j4", "Write numbers to 100 in Roman numerals", "Simon Rigelsford", 10, 1549, 8),
      v("Z-77bTpKf1U", "Year 4 Maths", "Plytime Learning", 6, 802, 2)
    ],
    "roman/big": [
      v("Jd0Hzyc1SMk", "Roman Numerals", "Periwinkle", 9, 1239075, 10905),
      v("P_qD1GJ1dR8", "Roman Numerals", "mathantics", 12, 1013730, 7853),
      v("vAmCV_lEqsc", "Roman Numerals", "Let's Do Math", 7, 238318, 1690)
    ],
    "roman/sums": [
      v("Jd0Hzyc1SMk", "Roman Numerals", "Periwinkle", 9, 1239075, 10905),
      v("P_qD1GJ1dR8", "Roman Numerals", "mathantics", 12, 1013730, 7853),
      v("vAmCV_lEqsc", "Roman Numerals", "Let's Do Math", 7, 238318, 1690)
    ],
    "roman/lines": [
      v("z1UmAgekzbs", "Roman Numerals", "The Banditz", 3, 2240195, 12644),
      v("49oWYxExWKE", "How to Read Roman Numerals", "Socratica Kids", 5, 867384, 7644),
      v("NrnXsKYpLJM", "Roman Numerals For Kids", "Homeschool Pop", 6, 823856, 5986)
    ],
    "perimeter/edge": [
      v("PcHr3XRCKqo", "Numberblocks Learn Perimeter with Zoom Bugs", "CBeebies", 2, 123838, 120),
      v("YnrZXfz6bH8", "Calculating area and perimeter", "BBC Bitesize for Teachers", 5, 10633, 53),
      v("AAY1bsazcgM", "Perimeter", "mathantics", 7, 4346015, 43425),
      v("MTSlKifo4js", "Perimeter for Kids", "Homeschool Pop", 6, 1351618, 10666),
      v("f-_ORANElu8", "Year 3 Calculating Perimeter", "Maendy Primary", 4, 1940, 13)
    ],
    "perimeter/missing": [
      v("tmt5fXhU7Rs", "Finding perimeter when a side length is missing", "Khan Academy", 4, 359180, 905),
      v("_sQ3dqhLsIw", "Finding missing side length when given perimeter", "Khan Academy", 5, 277018, 577),
      v("UyLTqfbhicw", "Find the Missing Side of a Rectangle, when you know the Perimeter", "Let's Do Math", 5, 185161, 1198),
      v("YHPgD2gyBOs", "Finding a Missing Side Length Given the Perimeter", "Math with Mr. J", 10, 38714, 486)
    ],
    "perimeter/joinsplit": [
      v("rBpsauKXPfs", "Finding the Perimeter and Area of a Composite Shape", "Math with Mr. J", 8, 874811, 9980),
      v("ORdigb0lFCk", "How to Find the Perimeter of a Composite Shape", "Math with Mr. J", 4, 132522, 1191),
      v("PUnimFre8Nc", "How Do You Calculate the Perimeter of Rectilinear Shapes?", "Twinkl Educational Publishing", 4, 15099, 81)
    ],
    "perimeter/polygons": [
      v("6mopAgqjkVM", "Intro to Perimeter for Kids: How to Find the Perimeter of Polygons - FreeSchool", "Free School", 4, 800714, 3130),
      v("dlHyZ1Hme1s", "Finding the Perimeter", "Math with Mr. J", 7, 795916, 6081),
      v("k6UFutxXcpw", "Perimeter - Finding Perimeter of Polygons", "Math & Learning Videos 4 Kids", 6, 304757, 1806),
      v("88kAK-4pn9Q", "Perimeter Of Compound Shapes // Finding Perimeter With Missing Sides", "Maths Tutor Tom", 8, 69921, 636)
    ]
  };
  var picks = NA.videoPicks || {};
  NA.worlds.forEach(function (w) {
    w.lessons.forEach(function (l) {
      var opts = L[l.key]; if (!opts) return;
      l.videoOptions = opts;
      var p = picks[l.key];
      l.videos = p === "none" ? [] : [opts.filter(function (x) { return x.id === p; })[0] || opts[0]];
    });
  });
})();
