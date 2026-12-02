/* Curated explainer videos (confirmed to exist 2026-11-29; titles and lengths read from YouTube, not watched end to end;
   all allowed embedding on 2026-12-02). Keyed "world/lesson": the FIRST video plays inside the lesson's Watch step,
   the rest are "watch another" extras. Every video also shows on its world's map. */
(function () {
  function v(title, channel, id, minutes, why) { return { title: title, channel: channel, id: id, url: 'https://www.youtube.com/watch?v=' + id, minutes: minutes, why: why }; }
  var L = {
    'fractions/what': [v('What is a fraction?', 'BBC Bitesize for Teachers', 'Cy2qMba9ruk', 2, 'Very short BBC Super Movers intro for ages 7–9.')],
    'fractions/bigger': [
      v('Comparing the size of unit fractions', 'Maths with Mum', 'cNcWJxiOMsw', 7, 'Bigger bottom number = smaller piece.'),
      v('Ordering and comparing fractions', 'BBC Bitesize for Teachers', 'jx9SDcidYH8', 4, 'Active BBC game: compare and order fractions.')
    ],
    'fractions/wall': [
      v('Using a fraction wall to find equivalent fractions', 'Tutoring Heroes', 'fiv7Y7Rf-14', 4, 'Visual fraction wall, ages 7+.'),
      v('Equivalent fractions (Primary)', 'Corbettmaths', 'oXRM-FdOE8w', 5, 'UK method: multiply or divide top and bottom.')
    ],
    'fractions/more': [v('Mixed numbers (Primary)', 'Corbettmaths', 'ubSuqP8TZNw', 5, 'Fractions bigger than one whole.')],
    'decimals/tenths': [v('Tenths and hundredths explained clearly', 'Maths with Mrs B.', 'dEPt9rsty84', 4, 'Short, covers both and the decimal point.')],
    'decimals/hundredths': [
      v('Year 4: decimals place value with an abacus', 'Maths Mind Benders', 'RukPV4rSmu8', 7, 'Hundredths shown with an abacus.'),
      v('Converting pounds and pence (Year 3, KS2)', 'Classroom Secrets', 'EPdoKP5xul4', 6, 'Money is where decimals first make sense.')
    ],
    'decimals/numberline': [v('How to show decimals on a number line', 'Maths with Mum', 'd37RFvToxRA', 7, 'Placing decimals on a line.')],
    'decimals/bigger': [
      v('How do you compare decimals? (KS2)', 'Twinkl', 'HPcbRCZun8E', 3, 'Comparing with a place value chart.'),
      v('Ordering decimals (Primary)', 'Corbettmaths', '2J-qikp7vTs', 6, 'Line up the point, compare place by place.')
    ],
    'decimals/adding': [v('Adding decimals (Primary)', 'Corbettmaths', 'R4bzu2nS3xE', 7, 'Column method with points lined up.')],
    'roman/letters': [v('How do you read and write Roman numerals? (KS2)', 'Twinkl', 'MVRzKsFbhVc', 4, 'Short intro to the symbols.')],
    'roman/add': [v('Read Roman numerals to 100 (Year 4)', 'Simon Rigelsford', 'z4zs3n5CY_4', 4, 'Reading numerals up to 100.')],
    'roman/takeaway': [
      v('Recognise Roman numerals to 100 (Year 4)', 'Plytime Learning', 'Z-77bTpKf1U', 6, 'Includes IV, IX, XL and XC.'),
      v('Write numbers to 100 in Roman numerals (Year 4)', 'Simon Rigelsford', 'uIbJ3GdC5j4', 10, 'From reading to writing.')
    ],
    'perimeter/edge': [
      v('Year 3: calculating perimeter', 'Maendy Primary', 'f-_ORANElu8', 4, 'Short UK primary lesson at the right level.'),
      v('Area vs perimeter: inside or around?', 'Pearls Valley Academy', 'KTRFHDLwxTc', 3, 'Inside versus around.'),
      v('Perimeter (Primary)', 'Corbettmaths', 'yqztl29H7I0', 8, 'Worked examples.')
    ],
    'perimeter/missing': [v('Find the missing side of a rectangle when you know the perimeter', "Let's Do Math", 'UyLTqfbhicw', 5, 'Halve the perimeter, then subtract.')],
    'perimeter/polygons': [v('Perimeter of compound shapes, with missing sides', 'Maths Tutor Tom', '88kAK-4pn9Q', 8, 'Find missing lengths first.')]
  };
  NA.worlds.forEach(function (w) {
    w.lessons.forEach(function (l) { if (L[l.key]) l.videos = (l.videos || []).concat(L[l.key]); });
  });
})();
