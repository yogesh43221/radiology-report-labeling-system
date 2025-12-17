// src/components/RankedReportPDF.jsx
import React from 'react';
import { Page, Text, View, Document, StyleSheet, Font } from '@react-pdf/renderer';

// --- Font Registration (Optional but Recommended for Specific Medical Fonts) ---
// Font.register({
//   family: 'Arial',
//   fonts: [
//     { src: '/fonts/arial.ttf' },
//     { src: '/fonts/arialbd.ttf', fontWeight: 'bold' },
//   ]
// });
// Font.registerHyphenationCallback(word => [word]);

// --- Styles ---
const styles = StyleSheet.create({
  page: {
    paddingTop: 35,
    paddingBottom: 50,
    paddingHorizontal: 30,
    fontFamily: 'Helvetica',
    fontSize: 10,
    lineHeight: 1.4,
    color: '#2D3748',
  },
  mainTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#2C5282',
    textAlign: 'center',
    marginBottom: 25,
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  noQuestionsText: {
    textAlign: 'center',
    fontSize: 12,
    color: '#4A5568',
    marginTop: 50,
    fontStyle: 'italic',
  },
  questionBlock: {
    marginBottom: 20,
  },
  questionBlockWithBorder: {
    borderTopWidth: 0.5,
    borderTopColor: '#A0AEC0',
    paddingTop: 20,
    marginTop: 20,
  },
  questionNumber: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#1A202C',
    marginBottom: 8,
  },
  questionTextContent: {
    fontSize: 11,
    color: '#2D3748',
    marginBottom: 15,
    textAlign: 'justify',
    lineHeight: 1.5,
  },
  answersContainer: {
    marginLeft: 10,
    marginTop: 5,
  },
  answerItem: {
    marginBottom: 12,
    padding: 10,
    borderWidth: 0.5,
    borderColor: '#CBD5E0',
    borderRadius: 3,
    backgroundColor: '#F7FAFC',
  },
  answerRank: {
    fontSize: 10,
    fontWeight: 'bold',
    color: '#2B6CB0',
    marginBottom: 5,
  },
  answerText: {
    fontSize: 9.5,
    color: '#4A5568',
    textAlign: 'justify',
    lineHeight: 1.6,
  },
  pageNumber: {
    position: 'absolute',
    fontSize: 8,
    bottom: 25,
    left: 0,
    right: 0,
    textAlign: 'center',
    color: '#718096',
  },
});

// --- PDF Document Component ---
const RankedReportPDF = ({ rankedQuestionsData }) => (
  <Document title="Ranked Questions Report" author="Medical Validation Platform">
    <Page size="A4" style={styles.page}>
      <Text style={styles.mainTitle}>Ranked Questions Report</Text>
      {/* Ensure no unintended whitespace characters exist between this Text and the conditional block below */}
      {(!rankedQuestionsData || rankedQuestionsData.length === 0) ? (
        <Text style={styles.noQuestionsText}>No questions have been ranked yet.</Text>
      ) : (
        rankedQuestionsData.map((question, index) => (
          <View
            key={question.id}
            style={[
              styles.questionBlock,
              index > 0 ? styles.questionBlockWithBorder : {},
            ]}
            wrap={false}
          >
            <Text style={styles.questionNumber}>Question {question.id.replace('q', '')}</Text>
            <Text style={styles.questionTextContent}>{question.questionText}</Text>
            {/* Ensure no unintended whitespace characters here */}
            <View style={styles.answersContainer}>
              {question.answers
                .slice()
                .sort((a, b) => (a.rank || Infinity) - (b.rank || Infinity))
                .map((answer) => (
                  <View key={answer.id} style={styles.answerItem} wrap={false}>
                    <Text style={styles.answerRank}>Rank: {answer.rank || 'N/A'}</Text>
                    <Text style={styles.answerText}>{answer.text}</Text>
                  </View>
                ))}
            </View>
          </View>
        ))
      )}
      {/* Ensure no unintended whitespace characters before the page number Text */}
      <Text style={styles.pageNumber} render={({ pageNumber, totalPages }) => (
        `${pageNumber} / ${totalPages}`
      )} fixed />
    </Page>
  </Document>
);

export default RankedReportPDF;