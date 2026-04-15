DROP TABLE IF EXISTS `q_authors`;
CREATE TABLE `q_authors` (
  `authorId` mediumint(9) NOT NULL AUTO_INCREMENT,
  `firstName` varchar(25) COLLATE utf8_unicode_ci NOT NULL,
  `lastName` varchar(25) COLLATE utf8_unicode_ci NOT NULL,
  `dob` date NOT NULL,
  `dod` date DEFAULT NULL,
  `sex` char(1) COLLATE utf8_unicode_ci NOT NULL,
  `profession` varchar(50) COLLATE utf8_unicode_ci NOT NULL,
  `country` varchar(25) COLLATE utf8_unicode_ci NOT NULL,
  `portrait` varchar(200) COLLATE utf8_unicode_ci NOT NULL,
  `biography` varchar(500) COLLATE utf8_unicode_ci NOT NULL,
  PRIMARY KEY (`authorId`)
) ENGINE=MyISAM DEFAULT CHARSET=utf8 COLLATE=utf8_unicode_ci;

INSERT INTO `q_authors` (`authorId`, `firstName`, `lastName`, `dob`, `dod`, `sex`, `profession`, `country`, `portrait`, `biography`) VALUES
