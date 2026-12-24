// Proverbs shown with hints.
// These are from the King James Version, which is public domain, so they are safe to use
// until the family types in their own NLT list. To change one, edit the text and keep the
// quotes and commas. Each line: [reference, text, translation].
window.HINT_VERSES = [
  ['Proverbs 3:5', 'Trust in the LORD with all thine heart; and lean not unto thine own understanding.', 'KJV'],
  ['Proverbs 3:6', 'In all thy ways acknowledge him, and he shall direct thy paths.', 'KJV'],
  ['Proverbs 16:3', 'Commit thy works unto the LORD, and thy thoughts shall be established.', 'KJV'],
  ['Proverbs 16:9', "A man's heart deviseth his way: but the LORD directeth his steps.", 'KJV'],
  ['Proverbs 15:22', 'Without counsel purposes are disappointed: but in the multitude of counsellors they are established.', 'KJV'],
  ['Proverbs 19:20', 'Hear counsel, and receive instruction, that thou mayest be wise in thy latter end.', 'KJV'],
  ['Proverbs 4:7', 'Wisdom is the principal thing; therefore get wisdom: and with all thy getting get understanding.', 'KJV'],
  ['Proverbs 12:15', 'The way of a fool is right in his own eyes: but he that hearkeneth unto counsel is wise.', 'KJV'],
  ['Proverbs 4:26', 'Ponder the path of thy feet, and let all thy ways be established.', 'KJV'],
  ['Proverbs 1:5', 'A wise man will hear, and will increase learning; and a man of understanding shall attain unto wise counsels.', 'KJV'],
  ['Proverbs 14:29', 'He that is slow to wrath is of great understanding: but he that is hasty of spirit exalteth folly.', 'KJV'],
  ['Proverbs 21:5', 'The thoughts of the diligent tend only to plenteousness; but of every one that is hasty only to want.', 'KJV']
];

// Encouraging verses shown at the end of every game, also from the public-domain
// King James Version. Each line: [reference, text, translation].
window.END_VERSES = [
  ['Isaiah 41:10', 'Fear thou not; for I am with thee: be not dismayed; for I am thy God: I will strengthen thee; yea, I will help thee; yea, I will uphold thee with the right hand of my righteousness.', 'KJV'],
  ['Jeremiah 29:11', 'For I know the thoughts that I think toward you, saith the LORD, thoughts of peace, and not of evil, to give you an expected end.', 'KJV'],
  ['Philippians 4:13', 'I can do all things through Christ which strengtheneth me.', 'KJV'],
  ['Joshua 1:9', 'Be strong and of a good courage; be not afraid, neither be thou dismayed: for the LORD thy God is with thee whithersoever thou goest.', 'KJV'],
  ['Psalm 46:1', 'God is our refuge and strength, a very present help in trouble.', 'KJV'],
  ['Isaiah 40:31', 'But they that wait upon the LORD shall renew their strength; they shall mount up with wings as eagles; they shall run, and not be weary; and they shall walk, and not faint.', 'KJV'],
  ['Psalm 23:1', 'The LORD is my shepherd; I shall not want.', 'KJV'],
  ['Matthew 11:28', 'Come unto me, all ye that labour and are heavy laden, and I will give you rest.', 'KJV'],
  ['Romans 8:28', 'And we know that all things work together for good to them that love God, to them who are the called according to his purpose.', 'KJV'],
  ['Lamentations 3:22-23', "It is of the LORD's mercies that we are not consumed, because his compassions fail not. They are new every morning: great is thy faithfulness.", 'KJV'],
  ['Zephaniah 3:17', 'The LORD thy God in the midst of thee is mighty; he will save, he will rejoice over thee with joy; he will rest in his love, he will joy over thee with singing.', 'KJV'],
  ['Psalm 118:24', 'This is the day which the LORD hath made; we will rejoice and be glad in it.', 'KJV'],
  ['Nehemiah 8:10', 'The joy of the LORD is your strength.', 'KJV'],
  ['Psalm 139:14', 'I will praise thee; for I am fearfully and wonderfully made: marvellous are thy works; and that my soul knoweth right well.', 'KJV'],
  ['Proverbs 31:25', 'Strength and honour are her clothing; and she shall rejoice in time to come.', 'KJV'],
  ['Proverbs 31:29', 'Many daughters have done virtuously, but thou excellest them all.', 'KJV'],
  ['Numbers 6:24-26', 'The LORD bless thee, and keep thee: The LORD make his face shine upon thee, and be gracious unto thee: The LORD lift up his countenance upon thee, and give thee peace.', 'KJV'],
  ['2 Corinthians 12:9', 'My grace is sufficient for thee: for my strength is made perfect in weakness.', 'KJV'],
  ['Psalm 34:18', 'The LORD is nigh unto them that are of a broken heart; and saveth such as be of a contrite spirit.', 'KJV'],
  ['John 14:27', 'Peace I leave with you, my peace I give unto you: not as the world giveth, give I unto you. Let not your heart be troubled, neither let it be afraid.', 'KJV'],
  ['Romans 15:13', 'Now the God of hope fill you with all joy and peace in believing, that ye may abound in hope, through the power of the Holy Ghost.', 'KJV'],
  ['Psalm 16:11', 'Thou wilt shew me the path of life: in thy presence is fulness of joy; at thy right hand there are pleasures for evermore.', 'KJV'],
  ['Psalm 30:5', 'Weeping may endure for a night, but joy cometh in the morning.', 'KJV'],
  ['Philippians 4:7', 'And the peace of God, which passeth all understanding, shall keep your hearts and minds through Christ Jesus.', 'KJV'],
  ['1 Peter 5:7', 'Casting all your care upon him; for he careth for you.', 'KJV'],
  ['Psalm 121:1-2', 'I will lift up mine eyes unto the hills, from whence cometh my help. My help cometh from the LORD, which made heaven and earth.', 'KJV'],
  ['Isaiah 43:1', 'Fear not: for I have redeemed thee, I have called thee by thy name; thou art mine.', 'KJV'],
  ['Hebrews 13:5', 'I will never leave thee, nor forsake thee.', 'KJV'],
  ['Psalm 37:4', 'Delight thyself also in the LORD; and he shall give thee the desires of thine heart.', 'KJV']
];

// A warm note shown under the verse. Add your own lines here.
window.END_NOTES = [
  'You are loved more than you know.',
  'Take a deep breath. You are doing beautifully.',
  'Whatever today held, you are held too.',
  'You bring so much light to the people around you.',
  'Rest a moment. You have earned it.',
  'God is not finished with today, and neither are you.',
  'Your kindness makes a bigger difference than you see.',
  'Strong, patient and graceful. That is you.',
  'One card at a time, one day at a time.',
  'You are a gift to this family.',
  'Smile. You are cherished.',
  'Every new deal is a fresh start, just like every morning.'
];
