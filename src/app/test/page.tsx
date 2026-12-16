"use client"
import React from "react";
import QuestionBox from "@/components/Home/Question";
import QuestionDetails from "@/components/Home/QuestionDetails";
import EditorText from "@/components/Text-Editor/EditorText";
import testing_array from "./test";
import { tag_array } from './test'
import TagComponent from "@/components/Utils/TagComponent";
import {Chart} from "@/components/Utils/Chart";

const page = () => {
    const chartData = [
        { visitors: 200, fill: "var(--color-safari)" },
    ]


    return (
        <>
            <QuestionDetails />
            <TagComponent tags={tag_array} />
            {
                testing_array.map((question, index) => (
                    <>
                        <QuestionBox
                            key={index}
                            questionTitle={question.questionTitle}
                            questionDescription={question.questionDescription}
                            totalViews={question.totalViews}
                            totalVotes={question.totalVotes}
                            authorName={question.authorName}
                            authorEmail={question.authorEmail}
                            totalComments={question.totalAnswer}
                            tags={question.tags}
                        />
                    </>
                ))
            }
            <EditorText />
            <Chart chartData={chartData} />
        </>
    )
}

export default page
